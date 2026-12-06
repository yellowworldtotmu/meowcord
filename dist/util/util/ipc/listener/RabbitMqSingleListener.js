"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RabbitMqSingleListener = void 0;
const tslib_1 = require("tslib");
const node_events_1 = tslib_1.__importDefault(require("node:events"));
const node_crypto_1 = require("node:crypto");
const prom_client_1 = require("prom-client");
const extensions_1 = require("@spacebar/extensions");
const Monitoring_1 = require("../../../monitoring/Monitoring");
const RabbitMqConnection_1 = require("../RabbitMqConnection");
const BaseEventListener_1 = require("./BaseEventListener");
const EventWork_1 = require("../EventWork");
class RabbitMqSingleListener extends BaseEventListener_1.BaseEventListener {
    static openListenersMetric;
    work = new EventWork_1.EventWork();
    host;
    transport;
    closing;
    eventEmitter;
    openListenersMetric;
    constructor(host) {
        super();
        this.eventEmitter = new node_events_1.default();
        const metricHost = new URL(host);
        metricHost.username = "";
        metricHost.password = "";
        this.host = metricHost.toString();
        this.transport = new RabbitMqConnection_1.RabbitMqConnection(host, "RabbitMQSingleListener", (connection) => this.setup(connection), () => this.close());
        RabbitMqSingleListener.openListenersMetric = Monitoring_1.Monitoring.attachMetric("spacebar_ipc_unix_listener_open_listener_count", new prom_client_1.Gauge({
            name: "spacebar_ipc_rabbitmqsingle_listener_open_listener_count",
            help: "Amount of open listeners on unix socket",
            labelNames: ["host"],
            registers: [],
        }));
        this.openListenersMetric = RabbitMqSingleListener.openListenersMetric.labels({
            host: this.host,
        });
    }
    init() {
        return this.transport.init();
    }
    async setup(connection) {
        const channel = await connection.createChannel();
        await channel.assertExchange("-", "fanout", { durable: false });
        const q = await channel.assertQueue("", {
            durable: false,
            exclusive: true,
            autoDelete: true,
            messageTtl: 5000,
        });
        const consumerTag = (0, node_crypto_1.randomUUID)();
        await channel.bindQueue(q.queue, "-", "");
        await channel.consume(q.queue, (opts) => {
            if (!opts)
                return;
            let data;
            try {
                data = JSON.parse(opts.content.toString());
                if (!data ||
                    typeof data.id !== "string" ||
                    !data.id ||
                    !data.event ||
                    typeof data.event !== "object" ||
                    Array.isArray(data.event) ||
                    typeof data.event.event !== "string" ||
                    !data.event.event)
                    throw new Error("Invalid event delivery");
            }
            catch {
                channel.reject(opts, false);
                console.error("[RabbitMQSingleListener] Rejected malformed event delivery");
                return;
            }
            try {
                this.eventEmitter.emit(data.id, data.event);
            }
            catch {
                console.error("[RabbitMQSingleListener] Event listener failed");
            }
            finally {
                channel.ack(opts);
            }
        }, {
            consumerTag,
        });
        return channel;
    }
    close() {
        if (this.closing)
            return this.closing;
        const work = this.work
            .close()
            .then(() => this.transport.close())
            .then(() => {
            RabbitMqSingleListener.openListenersMetric.remove({ host: this.host });
        });
        this.closing = work;
        return work;
    }
    async listen(event, callback) {
        const listener = (data) => {
            this.work.run(() => callback({
                ...data,
                cancel,
            }));
        };
        this.eventEmitter.addListener(event, listener);
        this.openListenersMetric.set((0, extensions_1.arraySum)(this.eventEmitter.eventNames().map((e) => this.eventEmitter.listeners(e).length)));
        const cancel = async () => {
            this.eventEmitter.removeListener(event, listener);
            this.eventEmitter.setMaxListeners(this.eventEmitter.getMaxListeners() - 1);
            this.openListenersMetric.set((0, extensions_1.arraySum)(this.eventEmitter.eventNames().map((e) => this.eventEmitter.listeners(e).length)));
        };
        this.eventEmitter.setMaxListeners(this.eventEmitter.getMaxListeners() + 1);
        return cancel;
    }
}
exports.RabbitMqSingleListener = RabbitMqSingleListener;
//# sourceMappingURL=RabbitMqSingleListener.js.map