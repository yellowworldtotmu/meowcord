import { Socket } from "node:net";
import { FSWatcher } from "node:fs";
import { Gauge } from "prom-client";
import { Event } from "@spacebar/util";
import { BaseEventWriter } from "./BaseEventWriter";
export declare class UnixSocketWriter extends BaseEventWriter {
    private static openConnectionsMetric;
    private static readonly maxQueuedEvents;
    private static readonly maxQueuedBytes;
    private readonly reserved;
    private queuedBytes;
    private flushing?;
    private readonly connections;
    private readonly identities;
    private readonly publishing;
    private stopping;
    private initialized;
    private closing?;
    socketPath: string;
    clients: {
        [key: string]: Socket;
    };
    watcher?: FSWatcher;
    backlog: Buffer[];
    broadcastLock: Promise<void>;
    openConnectionsMetric: Gauge.Internal<string>;
    constructor(socketPath: string);
    init(): Promise<void>;
    private socketIdentity;
    private connect;
    private connectUntilReady;
    private open;
    private wait;
    private cancelAttempt;
    private cancel;
    private updateMetric;
    emit(event: Event): Promise<void>;
    private full;
    private release;
    private flush;
    private enqueue;
    private publish;
    private write;
    private drain;
    close(): Promise<void>;
    private closeOnce;
}
//# sourceMappingURL=UnixSocketWriter.d.ts.map