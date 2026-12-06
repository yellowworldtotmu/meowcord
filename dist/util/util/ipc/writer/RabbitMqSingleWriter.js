"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RabbitMqSingleWriter = void 0;
const RabbitMqConnection_1 = require("../RabbitMqConnection");
const BaseEventWriter_1 = require("./BaseEventWriter");
class RabbitMqSingleWriter extends BaseEventWriter_1.BaseEventWriter {
    static maxQueuedEvents = 1024;
    static maxQueuedBytes = 16 * 1024 * 1024;
    transport;
    publishing = new Set();
    publication = Promise.resolve();
    queuedBytes = 0;
    closing;
    constructor(host) {
        super();
        this.transport = new RabbitMqConnection_1.RabbitMqConnection(host, "RabbitMQSingleWriter", (connection) => connection.createChannel(), () => this.close(), () => Promise.allSettled([...this.publishing]));
    }
    init() {
        return this.transport.init();
    }
    close() {
        if (this.closing)
            return this.closing;
        const work = this.closeOnce();
        this.closing = work;
        return work;
    }
    async closeOnce() {
        await Promise.allSettled([...this.publishing]);
        await this.transport.close();
    }
    emit(event) {
        if (this.closing)
            return Promise.reject(new Error("Event writer is closing"));
        try {
            if (this.publishing.size >= RabbitMqSingleWriter.maxQueuedEvents)
                throw this.full();
            const data = JSON.stringify({
                id: event.guild_id || event.channel_id || event.user_id || event.session_id,
                event,
            });
            const bytes = Buffer.byteLength(data);
            if (bytes > RabbitMqSingleWriter.maxQueuedBytes - this.queuedBytes)
                throw this.full();
            const payload = Buffer.from(data);
            this.queuedBytes += bytes;
            const work = this.publication
                .then(() => this.publish(payload))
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
    full() {
        return Object.assign(new Error("RabbitMQ event queue capacity exceeded"), {
            code: "IPC_QUEUE_FULL",
        });
    }
    async publish(payload) {
        const channel = this.transport.getChannel();
        await channel.assertExchange("-", "fanout", { durable: false });
        const accepted = channel.publish("-", "", payload, {});
        if (!accepted)
            await this.waitForDrain(channel);
    }
    waitForDrain(channel) {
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
            const failed = (error) => finish(error);
            channel.once("drain", drained);
            channel.once("close", closed);
            channel.once("error", failed);
        });
    }
}
exports.RabbitMqSingleWriter = RabbitMqSingleWriter;
//# sourceMappingURL=RabbitMqSingleWriter.js.map