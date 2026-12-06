import EventEmitter from "node:events";
import { Gauge } from "prom-client";
import { EventOpts } from "@spacebar/util";
import { BaseEventListener } from "./BaseEventListener";
export declare class RabbitMqSingleListener extends BaseEventListener {
    static openListenersMetric: Gauge;
    private readonly work;
    private readonly host;
    private readonly transport;
    private closing?;
    eventEmitter: EventEmitter;
    openListenersMetric: Gauge.Internal<string>;
    constructor(host: string);
    init(): Promise<void>;
    private setup;
    close(): Promise<void>;
    listen(event: string, callback: (event: EventOpts) => unknown): Promise<() => Promise<void>>;
}
//# sourceMappingURL=RabbitMqSingleListener.d.ts.map