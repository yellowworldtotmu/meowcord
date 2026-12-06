"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RabbitMqConnection = void 0;
const tslib_1 = require("tslib");
const amqplib_1 = tslib_1.__importDefault(require("amqplib"));
const ProcessLifecycle_1 = require("../ProcessLifecycle");
class RabbitMqConnection {
    host;
    label;
    setup;
    finalize;
    drain;
    connection;
    channel;
    connecting;
    closing;
    controller;
    timer;
    releaseDelay;
    stopping = false;
    registered = false;
    constructor(host, label, setup, finalize, drain = async () => { }) {
        this.host = host;
        this.label = label;
        this.setup = setup;
        this.finalize = finalize;
        this.drain = drain;
    }
    init(delay = false) {
        if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
            return Promise.resolve();
        if (!this.registered) {
            this.registered = true;
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("shutdownRequested", () => this.cancel());
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
                this.cancel();
                await this.connecting;
                await this.drain();
            });
            ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", this.finalize);
        }
        if (this.connecting)
            return this.connecting;
        if (this.connection && this.channel)
            return Promise.resolve();
        const work = this.connectUntilReady(delay).finally(() => {
            this.connecting = undefined;
        });
        this.connecting = work;
        return work;
    }
    getChannel() {
        if (!this.channel)
            throw new Error(`${this.label} has no active channel`);
        return this.channel;
    }
    cancel() {
        this.stopping = true;
        clearTimeout(this.timer);
        this.timer = undefined;
        this.releaseDelay?.();
        this.releaseDelay = undefined;
        this.controller?.abort();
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
        await this.connecting;
        const channel = this.channel;
        const connection = this.connection;
        this.channel = undefined;
        this.connection = undefined;
        await channel?.close().catch(() => { });
        await connection?.close();
    }
    wait() {
        return new Promise((resolve) => {
            this.releaseDelay = resolve;
            this.timer = setTimeout(() => {
                this.timer = undefined;
                this.releaseDelay = undefined;
                resolve();
            }, 1_000).unref();
        });
    }
    async connectUntilReady(delay) {
        while (!this.stopping && !ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
            if (delay)
                await this.wait();
            if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            const controller = new AbortController();
            this.controller = controller;
            let connection;
            try {
                console.log(`[${this.label}] Connecting`);
                const socketOptions = { timeout: 60_000, noDelay: true, signal: controller.signal };
                connection = await amqplib_1.default.connect(this.host, socketOptions);
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested) {
                    await connection.close();
                    return;
                }
                this.connection = connection;
                this.attach(connection);
                const channel = await this.setup(connection);
                if (this.connection !== connection) {
                    await channel.close().catch(() => { });
                    delay = true;
                    continue;
                }
                this.channel = channel;
                channel.on("error", () => console.error(`[${this.label}] Channel error`));
                channel.on("close", () => {
                    if (this.channel !== channel)
                        return;
                    this.channel = undefined;
                    void connection.close().catch(() => { });
                });
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                    return;
                console.log(`[${this.label}] Connected`);
                return;
            }
            catch {
                if (this.connection === connection) {
                    this.connection = undefined;
                    this.channel = undefined;
                }
                await connection?.close().catch(() => { });
                if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                    return;
                console.error(`[${this.label}] Connection failed; retrying`);
                delay = true;
            }
            finally {
                if (this.controller === controller)
                    this.controller = undefined;
            }
        }
    }
    attach(connection) {
        connection.on("error", () => console.error(`[${this.label}] Connection error`));
        connection.on("close", () => {
            if (this.connection !== connection)
                return;
            this.connection = undefined;
            this.channel = undefined;
            if (this.stopping || ProcessLifecycle_1.ProcessLifecycle.shutdownRequested)
                return;
            console.error(`[${this.label}] Connection closed`);
            void this.init(true).catch(() => console.error(`[${this.label}] Reconnection failed`));
        });
    }
}
exports.RabbitMqConnection = RabbitMqConnection;
//# sourceMappingURL=RabbitMqConnection.js.map