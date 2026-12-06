export interface GuildSubscriptionsBulkSchema {
    subscriptions: {
        [key: string]: GuildSubscriptionSchema;
    };
}
export type GuildSubscriptionSchema = Omit<LazyRequestSchema, "guild_id">;
export declare const GuildSubscriptionsBulkSchema: {
    $subscriptions: ObjectConstructor;
};
export interface LazyRequestSchema {
    guild_id: string;
    channels?: {
        /**
         * @items.type integer
         * @minItems 2
         * @maxItems 2
         */
        [key: string]: number[][];
    };
    activities?: boolean;
    threads?: boolean;
    typing?: true;
    members?: string[];
    member_updates?: boolean;
    thread_member_lists?: unknown[];
}
export declare const LazyRequestSchema: {
    guild_id: StringConstructor;
    $activities: BooleanConstructor;
    $channels: ObjectConstructor;
    $typing: BooleanConstructor;
    $threads: BooleanConstructor;
    $members: string[];
    $member_updates: BooleanConstructor;
    $thread_member_lists: unknown[];
};
//# sourceMappingURL=GuildSubscriptionsBulkSchema.d.ts.map