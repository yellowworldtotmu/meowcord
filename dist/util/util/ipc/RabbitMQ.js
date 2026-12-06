"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RabbitMQ = void 0;
exports.rabbitListen = rabbitListen;
const tslib_1 = require("tslib");
const node_crypto_1 = require("node:crypto");
const EventWork_1 = require("./EventWork");
const node_events_1 = tslib_1.__importDefault(require("node:events"));
const amqplib_1 = tslib_1.__importDefault(require("amqplib"));
const Config_1 = require("../Config");
const ProcessLifecycle_1 = require("../ProcessLifecycle");
class RabbitMQ {
    static connection = null;
    static channel = null;
    static events = new node_events_1.default();
    static isReconnecting = false;
    static stopping = false;
    static lifecycleRegistered = false;
    static connecting;
    static connectionController;
    static reconnectTimer;
    static releaseReconnect;
    static maxQueuedEvents = 1024;
    static maxQueuedBytes = 16 * 1024 * 1024;
    static publishing = new Set();
    static publication = Promise.resolve();
    static queuedBytes = 0;
    static closing;
    static BASE_RECONNECT_DELAY_MS = 500;
    static on(event, listener) {
        this.events.on(event, listener);
    }
    static off(event, listener) {
        this.events.off(event, listener);
    }
    static async init() {
        const host = Config_1.Config.get().rabbitmq.host;
        if (!host || this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return;
        this.installLifecycleListeners();
        await this.connect(host);
    }
    static installLifecycleListeners() {
        if (this.lifecycleRegistered)
            return;
        this.lifecycleRegistered = true;
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("shutdownRequested", () => this.cancelReconnect());
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => await this.stopReconnecting());
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", async () => await this.close());
    }
    static connect(host, delay = false) {
        if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return Promise.resolve();
        if (this.connecting)
            return this.connecting;
        if (this.connection)
            return Promise.resolve();
        const work = this.connectUntilReady(host, delay).finally(() => {
            this.connecting = undefined;
            this.isReconnecting = false;
        });
        this.connecting = work;
        return work;
    }
    static async connectUntilReady(host, delay) {
        this.isReconnecting = true;
        while (!this.stopping && !ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
            if (delay)
                await this.waitForReconnect();
            if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            const controller = new AbortController();
            this.connectionController = controller;
            let connection;
            try {
                console.log("[RabbitMQ] Connecting");
                const socketOptions = { timeout: 60_000, signal: controller.signal };
                connection = await amqplib_1.default.connect(host, socketOptions);
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
                    await connection.close();
                    return;
                }
                this.connection = connection;
                this.attachConnectionListeners(connection, host);
                await this.getSafeChannel();
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                    return;
                this.isReconnecting = false;
                console.log("[RabbitMQ] Connected successfully");
                this.events.emit("reconnected");
                if (this.connection === connection)
                    return;
                this.isReconnecting = true;
                delay = true;
            }
            catch {
                if (this.connection === connection) {
                    this.connection = null;
                    this.channel = null;
                }
                await connection?.close().catch(() => { });
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                    return;
                console.error("[RabbitMQ] Connection failed; retrying");
                delay = true;
            }
            finally {
                if (this.connectionController === controller)
                    this.connectionController = undefined;
            }
        }
    }
    static waitForReconnect() {
        return new Promise((resolve) => {
            this.releaseReconnect = resolve;
            this.reconnectTimer = setTimeout(() => {
                this.reconnectTimer = undefined;
                this.releaseReconnect = undefined;
                resolve();
            }, this.BASE_RECONNECT_DELAY_MS).unref();
        });
    }
    static attachConnectionListeners(connection, host) {
        connection.on("error", () => console.error("[RabbitMQ] Connection error"));
        connection.on("close", () => {
            if (this.connection !== connection)
                return;
            this.channel = null;
            this.connection = null;
            if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            console.error("[RabbitMQ] Connection closed");
            this.events.emit("disconnected");
            void this.connect(host, true).catch(() => console.error("[RabbitMQ] Reconnection failed"));
        });
    }
    static cancelReconnect() {
        this.stopping = true;
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = undefined;
        this.releaseReconnect?.();
        this.releaseReconnect = undefined;
        this.connectionController?.abort();
    }
    static async stopReconnecting() {
        this.cancelReconnect();
        await this.connecting;
        await Promise.allSettled([...this.publishing]);
    }
    static close() {
        if (this.closing)
            return this.closing;
        const work = this.closeOnce();
        this.closing = work;
        return work;
    }
    static async closeOnce() {
        await this.stopReconnecting();
        const channel = this.channel;
        const connection = this.connection;
        this.channel = null;
        this.connection = null;
        await channel?.close().catch(() => { });
        await connection?.close();
    }
    static async getSafeChannel() {
        if (!this.connection) {
            return Promise.reject(new Error("[RabbitMQ] No connection available"));
        }
        // Check if cached channel is still usable
        if (this.channel) {
            // amqplib channels have a 'closed' property when closed
            const isClosed = this.channel.closed;
            if (!isClosed) {
                return this.channel;
            }
            console.log("[RabbitMQ] Cached channel is closed, creating new one");
            this.channel = null;
        }
        try {
            this.channel = await this.connection.createChannel();
            console.log("[RabbitMQ] Channel created");
            this.channel.on("error", (err) => {
                console.error("[RabbitMQ] Channel error:", err);
            });
            const channel = this.channel;
            channel.on("close", () => {
                console.log("[RabbitMQ] Channel closed");
                if (this.channel === channel)
                    this.channel = null;
            });
            return this.channel;
        }
        catch (e) {
            console.error("[RabbitMQ] Failed to create channel:", e);
            this.channel = null;
            throw e;
        }
    }
    /**
     * Check if RabbitMQ is currently connected and ready.
     */
    static isConnected() {
        return this.connection !== null && !this.isReconnecting;
    }
    static publishEvent(id, payload) {
        if (this.closing)
            return Promise.reject(new Error("Event writer is closing"));
        try {
            if (this.publishing.size >= this.maxQueuedEvents)
                throw this.full();
            const data = `${typeof payload.data === "object" ? JSON.stringify(payload.data) : payload.data}`;
            const bytes = Buffer.byteLength(data);
            if (bytes > this.maxQueuedBytes - this.queuedBytes)
                throw this.full();
            const encoded = Buffer.from(data);
            const event = payload.event;
            this.queuedBytes += bytes;
            const work = this.publication
                .then(() => this.publish(id, event, encoded))
                .finally(() => {
                this.queuedBytes -= bytes;
                this.publishing.delete(work);
            });
            this.publication = work.catch(() => { });
            this.publishing.add(work);
            return work;
        }
        catch (error) {
            return Promise.reject(error);
        }
    }
    static full() {
        return Object.assign(new Error("RabbitMQ event queue capacity exceeded"), {
            code: "IPC_QUEUE_FULL",
        });
    }
    static async publish(id, event, payload) {
        for (let attempt = 0;; attempt++) {
            const channel = await this.getSafeChannel();
            let published = false;
            try {
                await channel.assertExchange(id, "fanout", { durable: false });
                const accepted = channel.publish(id, "", payload, { type: event });
                published = true;
                if (!accepted)
                    await this.waitForDrain(channel);
                return;
            }
            catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                const channelFailed = message.includes("Channel closed") || message.includes("IllegalOperationError") || message.includes("RESOURCE_ERROR");
                if (published || attempt >= 1 || !channelFailed)
                    throw error;
                if (this.channel === channel)
                    this.channel = null;
            }
        }
    }
    static waitForDrain(channel) {
        return new Promise((resolve, reject) => {
            const finish = (error) => {
                channel.off("drain", drained);
                channel.off("close", closed);
                channel.off("error", failed);
                if (error)
                    reject(error);
                else
                    resolve();
            };
            const drained = () => finish();
            const closed = () => finish(new Error("Event channel closed before its buffer drained"));
            const failed = () => finish(new Error("Event channel failed before its buffer drained"));
            channel.once("drain", drained);
            channel.once("close", closed);
            channel.once("error", failed);
        });
    }
}
exports.RabbitMQ = RabbitMQ;
async function rabbitListen(channel, id, callback, opts) {
    const work = new EventWork_1.EventWork();
    await channel.assertExchange(id, "fanout", { durable: false });
    const q = await channel.assertQueue("", {
        exclusive: true,
        autoDelete: true,
        messageTtl: 5000,
    });
    const consumerTag = (0, node_crypto_1.randomUUID)();
    const cancel = async () => {
        try {
            await channel.unbindQueue(q.queue, id, "");
            await channel.cancel(consumerTag);
        }
        catch (e) {
            console.log("[RabbitMQ] Error while cancelling channel (may be expected):", e instanceof Error ? e.message : e);
        }
    };
    await channel.bindQueue(q.queue, id, "");
    await channel.consume(q.queue, (opts) => {
        if (!opts)
            return;
        const data = JSON.parse(opts.content.toString());
        const event = opts.properties.type;
        work.run(() => callback({
            event,
            data,
            acknowledge() {
                channel.ack(opts);
            },
            channel,
            cancel,
        }));
        // rabbitCh.ack(opts);
    }, {
        noAck: !opts?.acknowledge,
        consumerTag: consumerTag,
    });
    return cancel;
}
//# sourceMappingURL=RabbitMQ.js.map