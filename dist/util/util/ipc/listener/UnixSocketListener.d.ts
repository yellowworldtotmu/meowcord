import EventEmitter from "node:events";
import { Server } from "node:net";
import { Gauge } from "prom-client";
import { EventOpts } from "@spacebar/util";
import { BaseEventListener } from "./BaseEventListener";
export declare class UnixSocketListener extends BaseEventListener {
    static openConnectionsMetric?: Gauge;
    static openListenersMetric?: Gauge;
    private readonly work;
    private readonly connections;
    private starting?;
    private closing?;
    private probe?;
    private registered;
    private closed;
    private alias?;
    eventEmitter: EventEmitter;
    socketPath: string;
    server?: Server;
    isInitialized: boolean;
    openConnectionsMetric: Gauge.Internal<string>;
    openListenersMetric: Gauge.Internal<string>;
    constructor(socketPath: string);
    init(): Promise<void>;
    private identity;
    private preparePath;
    private start;
    private accept;
    close(): Promise<void>;
    private closeOnce;
    private closeServer;
    private removeAlias;
    listen(event: string, callback: (event: EventOpts) => unknown): Promise<() => Promise<void>>;
}
//# sourceMappingURL=UnixSocketListener.d.ts.map