import type { EntityManager } from "typeorm";
export declare const InsightsInterval: {
    readonly HOURLY: 0;
    readonly DAILY: 1;
    readonly WEEKLY: 2;
    readonly MONTHLY: 3;
};
export declare const LEAVER_TENURE_LABELS: string[];
export type InsightsMetrics = Record<string, Record<string, number>>;
export type InsightsBucket = {
    start: string;
    end: string;
    metrics: InsightsMetrics;
};
type Row = {
    guild_id: string;
    day: string;
    metric: string;
    key: string;
    value: number;
};
declare const dayOf: (ms: number) => string;
export declare class GuildInsights {
    static day: typeof dayOf;
    static increment(guildId: string, entries: [metric: string, key: string, amount: number, day?: string][]): Promise<void>;
    static recordJoin(guildId: string, source?: {
        source_invite_code?: string | null;
        join_source_type?: number | null;
    }): void;
    static recordLeave(guildId: string, ...joinedAt: (Date | null | undefined)[]): void;
    static markActivity(channelId: string, userId: string, kinds: number): Promise<void>;
    static visit(channelId: string, userId: string): void;
    static voiceJoined(guildId: string | null | undefined, channelId: string, userId: string): void;
    static voiceLeft(guildId: string | null | undefined, channelId: string, connectedAt?: number | null): void;
    static computeRange(startDay: string, endDay: string, guildId?: string): Promise<Map<string, InsightsMetrics>>;
    static membership(day: string, guildId?: string): Promise<Map<string, number>>;
    static retained(cohortDay: string, guildId?: string): Promise<Map<string, number>>;
    static retainedByDay(guildId: string, startDay: string, endDay: string): Promise<Map<string, number>>;
    static write(rows: Row[], executor?: Pick<EntityManager, "query">): Promise<void>;
    static rollup(day: string): Promise<boolean>;
    static rollupPending(): Promise<number>;
    private static rollupPendingOnce;
    static startRollups(): NodeJS.Timeout | undefined;
    static daily(guildId: string, startDay: string, endDay: string): Promise<Map<string, InsightsMetrics>>;
    static bucketOf(day: string, interval: number): string;
    static report(guildId: string, start: Date | null, end: Date | null, interval: number): Promise<InsightsBucket[]>;
    static buildReport(guildId: string, startDay: string, endDay: string, interval: number): Promise<{
        start: string;
        end: string;
        metrics: InsightsMetrics;
    }[]>;
}
export {};
//# sourceMappingURL=GuildInsights.d.ts.map