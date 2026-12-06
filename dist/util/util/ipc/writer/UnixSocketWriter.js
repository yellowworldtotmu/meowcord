"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnixSocketWriter = void 0;
const tslib_1 = require("tslib");
const node_net_1 = tslib_1.__importDefault(require("node:net"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const prom_client_1 = require("prom-client");
const Monitoring_1 = require("../../../monitoring/Monitoring");
const ProcessLifecycle_1 = require("../../ProcessLifecycle");
const BaseEventWriter_1 = require("./BaseEventWriter");
class UnixSocketWriter extends BaseEventWriter_1.BaseEventWriter {
    static openConnectionsMetric;
    static maxQueuedEvents = 1024;
    static maxQueuedBytes = 16 * 1024 * 1024;
    reserved = new Set();
    queuedBytes = 0;
    flushing;
    connections = new Map();
    identities = new Map();
    publishing = new Set();
    stopping = false;
    initialized = false;
    closing;
    socketPath;
    clients = {};
    watcher;
    backlog = [];
    broadcastLock = Promise.resolve();
    openConnectionsMetric;
    constructor(socketPath) {
        super();
        this.socketPath = socketPath;
        UnixSocketWriter.openConnectionsMetric = Monitoring_1.Monitoring.attachMetric("spacebar_ipc_unix_writer_open_connection_count", new prom_client_1.Gauge({
            name: "spacebar_ipc_unix_writer_open_connection_count",
            help: "Amount of open outbound connections on unix socket",
            labelNames: ["path"],
            registers: [],
        }));
        this.openConnectionsMetric = UnixSocketWriter.openConnectionsMetric.labels({
            path: socketPath,
        });
    }
    async init() {
        if (this.initialized || this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return;
        if (!node_fs_1.default.statSync(this.socketPath).isDirectory())
            throw new Error("Unix socket path is not a directory");
        this.watcher = node_fs_1.default.watch(this.socketPath, (event, file) => {
            if (this.stopping || (event !== "rename" && event !== "change") || !file?.endsWith(".sock"))
                return;
            const fullPath = node_path_1.default.join(this.socketPath, file);
            if (this.socketIdentity(fullPath))
                this.connect(file);
            else {
                this.cancelAttempt(this.connections.get(fullPath));
                const socket = this.clients[fullPath];
                delete this.clients[fullPath];
                this.identities.delete(fullPath);
                socket?.destroy();
                this.updateMetric();
            }
        });
        this.watcher.on("error", () => console.error("[UnixSocketWriter] Socket watcher failed"));
        this.watcher.unref();
        this.initialized = true;
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("shutdownRequested", () => this.cancel());
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
            this.cancel();
            await this.drain();
        });
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", () => this.close());
        for (const file of node_fs_1.default.readdirSync(this.socketPath).sort())
            if (file.endsWith(".sock"))
                this.connect(file);
    }
    socketIdentity(fullPath) {
        try {
            const stat = node_fs_1.default.statSync(fullPath, { bigint: true });
            return stat.isSocket() ? `${stat.dev}:${stat.ino}` : undefined;
        }
        catch {
            return undefined;
        }
    }
    connect(file, delay = 0) {
        if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return;
        const fullPath = node_path_1.default.join(this.socketPath, file);
        const identity = this.socketIdentity(fullPath);
        if (!identity)
            return;
        const active = this.connections.get(fullPath);
        if (active && !active.cancelled && active.identity === identity)
            return;
        const socket = this.clients[fullPath];
        if (socket && !socket.destroyed && this.identities.get(fullPath) === identity)
            return;
        this.cancelAttempt(active);
        delete this.clients[fullPath];
        socket?.destroy();
        const attempt = { identity, cancelled: false, ready: false };
        this.connections.set(fullPath, attempt);
        attempt.work = this.connectUntilReady(file, fullPath, attempt, delay).finally(() => {
            if (this.connections.get(fullPath) === attempt)
                this.connections.delete(fullPath);
        });
    }
    async connectUntilReady(file, fullPath, attempt, delay) {
        for (let tries = 1; tries <= 10; tries++) {
            if (delay)
                await this.wait(attempt, delay);
            if (this.stopping || attempt.cancelled || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            if (this.socketIdentity(fullPath) !== attempt.identity) {
                this.connect(file);
                return;
            }
            try {
                await this.open(file, fullPath, attempt);
                return;
            }
            catch {
                if (this.stopping || attempt.cancelled || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                    return;
                delay = (tries + 1) ** 3.5;
            }
        }
        console.error("[UnixSocketWriter] Socket connection attempts exhausted");
    }
    open(file, fullPath, attempt) {
        return new Promise((resolve, reject) => {
            const socket = node_net_1.default.createConnection(fullPath);
            attempt.socket = socket;
            this.clients[fullPath] = socket;
            this.identities.set(fullPath, attempt.identity);
            socket.once("connect", () => {
                if (this.stopping || attempt.cancelled || this.clients[fullPath] !== socket) {
                    socket.destroy();
                    resolve();
                    return;
                }
                attempt.ready = true;
                this.updateMetric();
                resolve();
                void this.flush().catch(() => console.error("[UnixSocketWriter] Backlog delivery failed"));
            });
            socket.on("error", () => {
                if (!attempt.ready)
                    reject(new Error("Socket connection failed"));
            });
            socket.on("close", () => {
                if (!attempt.ready)
                    reject(new Error("Socket closed before connection"));
                if (this.clients[fullPath] !== socket)
                    return;
                delete this.clients[fullPath];
                this.identities.delete(fullPath);
                this.updateMetric();
                if (attempt.ready && !this.stopping)
                    void attempt.work?.then(() => this.connect(file, 1000));
            });
        });
    }
    wait(attempt, delay) {
        return new Promise((resolve) => {
            attempt.release = resolve;
            attempt.timer = setTimeout(() => {
                attempt.timer = undefined;
                attempt.release = undefined;
                resolve();
            }, delay).unref();
        });
    }
    cancelAttempt(attempt) {
        if (!attempt)
            return;
        attempt.cancelled = true;
        clearTimeout(attempt.timer);
        attempt.timer = undefined;
        attempt.release?.();
        attempt.release = undefined;
        if (!attempt.ready)
            attempt.socket?.destroy();
    }
    cancel() {
        this.stopping = true;
        this.watcher?.close();
        this.watcher = undefined;
        for (const attempt of this.connections.values())
            this.cancelAttempt(attempt);
    }
    updateMetric() {
        if (!this.closing)
            this.openConnectionsMetric.set(Object.values(this.clients).filter((socket) => !socket.destroyed && !socket.connecting).length);
    }
    emit(event) {
        if (this.closing)
            return Promise.reject(new Error("Event writer is closing"));
        try {
            if (this.reserved.size >= UnixSocketWriter.maxQueuedEvents)
                throw this.full();
            const data = JSON.stringify({
                id: event.guild_id || event.channel_id || event.user_id || event.session_id,
                event,
            });
            const bytes = Buffer.byteLength(data) + 4;
            if (bytes > UnixSocketWriter.maxQueuedBytes - this.queuedBytes)
                throw this.full();
            const framed = Buffer.allocUnsafe(bytes);
            framed.writeUInt32BE(bytes - 4);
            framed.write(data, 4, "utf8");
            this.reserved.add(framed);
            this.queuedBytes += bytes;
            return this.enqueue(framed);
        }
        catch (error) {
            return Promise.reject(error);
        }
    }
    full() {
        return Object.assign(new Error("Unix event queue capacity exceeded"), {
            code: "IPC_QUEUE_FULL",
        });
    }
    release(framed) {
        if (!this.reserved.delete(framed))
            return;
        this.queuedBytes -= framed.length;
    }
    flush() {
        if (this.flushing)
            return this.flushing;
        if (!this.backlog.length)
            return Promise.resolve();
        this.flushing = this.enqueue().finally(() => {
            this.flushing = undefined;
        });
        return this.flushing;
    }
    enqueue(framed) {
        if (this.closing) {
            if (framed)
                this.release(framed);
            return Promise.reject(new Error("Event writer is closing"));
        }
        const work = this.broadcastLock.then(() => this.publish(framed)).finally(() => this.publishing.delete(work));
        this.broadcastLock = work.catch(() => { });
        this.publishing.add(work);
        return work;
    }
    async publish(framed) {
        const sockets = Object.values(this.clients).filter((socket) => !socket.destroyed);
        if (!sockets.length) {
            if (framed) {
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
                    this.release(framed);
                    throw new Error("Event writer has no connected listeners");
                }
                this.backlog.push(framed);
            }
            return;
        }
        const pending = this.backlog.splice(0);
        if (framed)
            pending.push(framed);
        try {
            for (const payload of pending) {
                await Promise.all(sockets.map((socket) => this.write(socket, payload).catch(() => console.error("[UnixSocketWriter] Socket delivery failed"))));
                this.release(payload);
            }
        }
        finally {
            for (const payload of pending)
                this.release(payload);
        }
    }
    write(socket, framed) {
        return new Promise((resolve, reject) => {
            let settled = false;
            const finish = (error) => {
                if (settled)
                    return;
                settled = true;
                socket.off("close", closed);
                socket.off("error", failed);
                if (error)
                    reject(error);
                else
                    resolve();
            };
            const closed = () => finish(new Error("Socket closed before its write completed"));
            const failed = () => finish(new Error("Socket failed before its write completed"));
            socket.once("close", closed);
            socket.once("error", failed);
            try {
                socket.write(framed, (error) => finish(error ? new Error("Socket write failed") : undefined));
            }
            catch {
                failed();
            }
        });
    }
    async drain() {
        await Promise.allSettled([...this.connections.values()].map((attempt) => attempt.work));
        await Promise.allSettled([...this.publishing]);
    }
    close() {
        if (this.closing)
            return this.closing;
        const work = this.closeOnce();
        this.closing = work;
        return work;
    }
    async closeOnce() {
        this.cancel();
        await this.drain();
        const sockets = Object.values(this.clients);
        this.clients = {};
        this.identities.clear();
        for (const socket of sockets)
            socket.destroy();
        this.backlog = [];
        this.reserved.clear();
        this.queuedBytes = 0;
        UnixSocketWriter.openConnectionsMetric.remove({ path: this.socketPath });
    }
}
exports.UnixSocketWriter = UnixSocketWriter;
//# sourceMappingURL=UnixSocketWriter.js.map