"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnixSocketListener = void 0;
const tslib_1 = require("tslib");
const node_events_1 = tslib_1.__importDefault(require("node:events"));
const node_crypto_1 = require("node:crypto");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_net_1 = tslib_1.__importDefault(require("node:net"));
const prom_client_1 = require("prom-client");
const extensions_1 = require("@spacebar/extensions");
const BaseEventListener_1 = require("./BaseEventListener");
const ProcessLifecycle_1 = require("../../ProcessLifecycle");
const Monitoring_1 = require("../../../monitoring/Monitoring");
const EventWork_1 = require("../EventWork");
class UnixSocketListener extends BaseEventListener_1.BaseEventListener {
    static openConnectionsMetric;
    static openListenersMetric;
    work = new EventWork_1.EventWork();
    connections = new Set();
    starting;
    closing;
    probe;
    registered = false;
    closed = false;
    alias;
    eventEmitter;
    socketPath;
    server;
    isInitialized = false;
    openConnectionsMetric;
    openListenersMetric;
    constructor(socketPath) {
        super();
        this.eventEmitter = new node_events_1.default();
        this.socketPath = socketPath;
        UnixSocketListener.openConnectionsMetric = Monitoring_1.Monitoring.attachMetric("spacebar_ipc_unix_listener_open_connection_count", new prom_client_1.Gauge({
            name: "spacebar_ipc_unix_listener_open_connection_count",
            help: "Amount of open inbound connections on unix socket",
            labelNames: ["path"],
            registers: [],
        }));
        this.openConnectionsMetric = UnixSocketListener.openConnectionsMetric.labels({
            path: socketPath,
        });
        UnixSocketListener.openListenersMetric = Monitoring_1.Monitoring.attachMetric("spacebar_ipc_unix_listener_open_listener_count", new prom_client_1.Gauge({
            name: "spacebar_ipc_unix_listener_open_listener_count",
            help: "Amount of open listeners on unix socket",
            labelNames: ["path"],
            registers: [],
        }));
        this.openListenersMetric = UnixSocketListener.openListenersMetric.labels({ path: socketPath });
    }
    init() {
        if (this.closed || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested || this.isInitialized)
            return Promise.resolve();
        if (this.starting)
            return this.starting;
        if (!this.registered) {
            this.registered = true;
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", () => this.close());
        }
        const work = this.start().finally(() => {
            this.starting = undefined;
        });
        this.starting = work;
        return work;
    }
    identity(file) {
        try {
            const stat = node_fs_1.default.lstatSync(file, { bigint: true });
            return stat.isSocket() ? `${stat.dev}:${stat.ino}` : undefined;
        }
        catch (error) {
            if (error.code === "ENOENT")
                return undefined;
            throw error;
        }
    }
    async preparePath() {
        const identity = this.identity(this.socketPath);
        if (!identity)
            return;
        await new Promise((resolve, reject) => {
            const probe = node_net_1.default.createConnection(this.socketPath);
            this.probe = probe;
            let settled = false;
            const finish = (error) => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(timer);
                this.probe = undefined;
                probe.destroy();
                if (error)
                    reject(error);
                else
                    resolve();
            };
            const occupied = () => Object.assign(new Error("Unix socket path is in use"), { code: "EADDRINUSE" });
            const timer = setTimeout(() => finish(occupied()), 1000).unref();
            probe.once("connect", () => finish(occupied()));
            probe.on("error", (error) => {
                finish(error.code === "ECONNREFUSED" || error.code === "ENOENT" ? undefined : error);
            });
            probe.once("close", () => finish(this.closed ? undefined : occupied()));
        });
        if (!this.closed && this.identity(this.socketPath) === identity)
            node_fs_1.default.unlinkSync(this.socketPath);
    }
    async start() {
        try {
            await this.preparePath();
            if (this.closed || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            const nameLength = Math.min(12, Buffer.byteLength(node_path_1.default.basename(this.socketPath)));
            const name = (0, node_crypto_1.randomBytes)(9).toString("base64url");
            const boundName = nameLength === 1 ? name[0] : `.${name.slice(0, nameLength - 1)}`;
            const boundPath = node_path_1.default.join(node_path_1.default.dirname(this.socketPath), boundName);
            const server = (this.server = node_net_1.default.createServer((socket) => this.accept(socket)));
            server.on("error", () => console.error("[UnixSocketListener] Socket server failed"));
            await new Promise((resolve, reject) => {
                const ready = () => {
                    server.off("error", failed);
                    resolve();
                };
                const failed = (error) => {
                    server.off("listening", ready);
                    reject(error);
                };
                server.once("listening", ready);
                server.once("error", failed);
                server.listen(boundPath);
            });
            if (this.closed || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            node_fs_1.default.linkSync(boundPath, this.socketPath);
            const identity = this.identity(this.socketPath);
            if (!identity)
                throw new Error("Unix socket discovery path is missing");
            this.alias = { path: this.socketPath, identity };
            this.isInitialized = true;
        }
        catch (error) {
            await this.closeServer();
            this.removeAlias();
            throw error;
        }
    }
    accept(socket) {
        if (this.closed || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
            socket.destroy();
            return;
        }
        this.connections.add(socket);
        this.openConnectionsMetric.set(this.connections.size);
        let buffer = Buffer.alloc(0);
        socket.on("data", (data) => {
            if (this.closed)
                return;
            buffer = Buffer.concat([buffer, data]);
            while (!this.closed && buffer.length >= 4) {
                const length = buffer.readUInt32BE();
                if (buffer.length < 4 + length)
                    break;
                const message = buffer.subarray(4, 4 + length);
                buffer = buffer.subarray(4 + length);
                try {
                    const payload = JSON.parse(message.toString());
                    this.eventEmitter.emit(payload.id, payload.event);
                }
                catch {
                    console.error("[UnixSocketListener] Event delivery failed");
                }
            }
        });
        socket.on("error", () => console.error("[UnixSocketListener] Socket client failed"));
        socket.on("close", () => {
            buffer = Buffer.alloc(0);
            this.connections.delete(socket);
            if (!this.closed)
                this.openConnectionsMetric.set(this.connections.size);
        });
    }
    close() {
        if (this.closing)
            return this.closing;
        this.closed = true;
        this.probe?.destroy();
        const work = this.closeOnce();
        this.closing = work;
        return work;
    }
    async closeOnce() {
        await this.starting?.catch(() => { });
        for (const socket of this.connections)
            socket.destroy();
        await this.closeServer();
        this.connections.clear();
        this.removeAlias();
        await this.work.close();
        this.eventEmitter.removeAllListeners();
        this.eventEmitter.setMaxListeners(10);
        this.isInitialized = false;
        UnixSocketListener.openConnectionsMetric?.remove({ path: this.socketPath });
        UnixSocketListener.openListenersMetric?.remove({ path: this.socketPath });
    }
    closeServer() {
        const server = this.server;
        if (!server)
            return Promise.resolve();
        return new Promise((resolve, reject) => {
            server.close((error) => {
                if (error && error.code !== "ERR_SERVER_NOT_RUNNING")
                    reject(error);
                else
                    resolve();
            });
        });
    }
    removeAlias() {
        if (!this.alias)
            return;
        if (this.identity(this.alias.path) === this.alias.identity)
            node_fs_1.default.unlinkSync(this.alias.path);
        this.alias = undefined;
    }
    async listen(event, callback) {
        if (this.closed)
            throw new Error("Event listener is closing");
        let cancelled = false;
        const listener = (data) => this.work.run(() => callback({ ...data, cancel }));
        const cancel = async () => {
            if (cancelled)
                return;
            cancelled = true;
            this.eventEmitter.removeListener(event, listener);
            this.eventEmitter.setMaxListeners(Math.max(10, this.eventEmitter.getMaxListeners() - 1));
            if (!this.closed)
                this.openListenersMetric.set((0, extensions_1.arraySum)(this.eventEmitter.eventNames().map((name) => this.eventEmitter.listenerCount(name))));
        };
        this.eventEmitter.addListener(event, listener);
        this.eventEmitter.setMaxListeners(this.eventEmitter.getMaxListeners() + 1);
        this.openListenersMetric.set((0, extensions_1.arraySum)(this.eventEmitter.eventNames().map((name) => this.eventEmitter.listenerCount(name))));
        return cancel;
    }
}
exports.UnixSocketListener = UnixSocketListener;
//# sourceMappingURL=UnixSocketListener.js.map