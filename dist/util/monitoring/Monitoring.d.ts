import { IncomingMessage, ServerResponse } from "node:http";
import { Application } from "express";
import { Metric } from "prom-client";
export declare class Monitoring {
    static isInitialised: boolean;
    private static eventLoop?;
    static snapshot(): Promise<{
        sampled_at: string;
        scope: string;
        node: string;
        uptime_seconds: number;
        memory: NodeJS.MemoryUsage;
        cpu_seconds: {
            [k: string]: number;
        } | null;
        event_loop: {
            mean_ms: number;
            p95_ms: number;
            p99_ms: number;
            max_ms: number;
        };
        requests: number;
        errors: number;
        rate_limited: number;
        routes: {
            path: string;
            method: string;
            requests: number;
            errors: number;
            limited: number;
            seconds: number;
            mean_ms: number;
        }[];
    }>;
    static init(): Promise<void>;
    static attachMetric<T extends Metric>(name: string, metric: T): T;
    private static attached;
    static attach(app: Application): void;
    static handleRawRequest(req: IncomingMessage, res: ServerResponse): Promise<void>;
}
//# sourceMappingURL=Monitoring.d.ts.map