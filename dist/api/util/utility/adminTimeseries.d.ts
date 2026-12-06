import type { Rights } from "@spacebar/util/util/Rights";
export declare const TIMESERIES_TTL_MS = 60000;
export declare const TIMESERIES_RANGES: {
    readonly "24h": {
        readonly buckets: 24;
        readonly bucketMs: number;
        readonly bucket: "hour";
    };
    readonly "7d": {
        readonly buckets: 7;
        readonly bucketMs: number;
        readonly bucket: "day";
    };
    readonly "30d": {
        readonly buckets: 30;
        readonly bucketMs: number;
        readonly bucket: "day";
    };
    readonly "90d": {
        readonly buckets: 90;
        readonly bucketMs: number;
        readonly bucket: "day";
    };
};
export type TimeseriesRange = keyof typeof TIMESERIES_RANGES;
export declare const TIMESERIES_METRICS: {
    readonly accounts: {
        readonly access: "ADMIN_PANEL";
        readonly unit: "count";
    };
    readonly messages: {
        readonly access: "ADMIN_PANEL";
        readonly unit: "count";
    };
    readonly active_users: {
        readonly access: "ADMIN_PANEL";
        readonly unit: "count";
    };
    readonly servers: {
        readonly access: "ADMIN_PANEL";
        readonly unit: "count";
    };
    readonly reports_opened: {
        readonly access: "VIEW_MODERATION";
        readonly unit: "count";
    };
    readonly reports_closed: {
        readonly access: "VIEW_MODERATION";
        readonly unit: "count";
    };
    readonly automod_actions: {
        readonly access: "VIEW_MODERATION";
        readonly unit: "count";
    };
    readonly federation: {
        readonly access: "OPERATOR";
        readonly unit: "count";
    };
    readonly attachment_bytes: {
        readonly access: "OPERATOR";
        readonly unit: "bytes";
    };
};
export type TimeseriesMetric = keyof typeof TIMESERIES_METRICS;
export interface TimeseriesWindow {
    range: TimeseriesRange;
    bucket: "hour" | "day";
    bucketMs: number;
    buckets: number;
    start: number;
    end: number;
    previousStart: number;
    previousEnd: number;
}
export declare function timeseriesWindow(range: TimeseriesRange, now: number, utcOffsetMinutes?: number): TimeseriesWindow;
export declare function bucketStarts(window: TimeseriesWindow): string[];
export declare function fillBuckets(window: TimeseriesWindow, rows: {
    bucket: number | string | null;
    value: number | string | null;
}[]): number[];
export declare function parseTimeseriesQuery(query: Record<string, unknown>): {
    metric: TimeseriesMetric;
    range: TimeseriesRange;
    utcOffset: number;
};
export declare function canReadMetric(rights: Rights, metric: TimeseriesMetric): boolean;
export declare function loadTimeseries(metric: TimeseriesMetric, range: TimeseriesRange, utcOffset: number, now?: number): Promise<{
    metric: "accounts" | "active_users" | "attachment_bytes" | "automod_actions" | "federation" | "messages" | "reports_closed" | "reports_opened" | "servers";
    range: "24h" | "30d" | "7d" | "90d";
    bucket: "day" | "hour";
    unit: "bytes" | "count";
    utc_offset: number;
    start: string;
    end: string;
    buckets: string[];
    series: {
        points: number[];
        total: number;
        previous_total: number;
        key: "accounts" | "active_users" | "attachment_bytes" | "automod_actions" | "messages" | "reports_closed" | "reports_opened" | "servers";
    }[] | ({
        key: string;
        points: number[];
        total: number;
        previous_total: null;
    } | {
        key: string;
        points: number[];
        total: number;
        previous_total: null;
        instances: number;
    })[];
    stored_bytes?: number | null | undefined;
}>;
export type TimeseriesResult = Awaited<ReturnType<typeof loadTimeseries>>;
export declare function cachedTimeseries(metric: TimeseriesMetric, range: TimeseriesRange, utcOffset: number, now?: () => number): Promise<{
    value: TimeseriesResult;
    sampled_at: string;
    expires: number;
}>;
//# sourceMappingURL=adminTimeseries.d.ts.map