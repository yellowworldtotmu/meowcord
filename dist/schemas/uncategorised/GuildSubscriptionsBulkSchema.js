"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LazyRequestSchema = exports.GuildSubscriptionsBulkSchema = void 0;
exports.GuildSubscriptionsBulkSchema = {
    $subscriptions: Object,
};
exports.LazyRequestSchema = {
    guild_id: String,
    $activities: Boolean,
    $channels: Object,
    $typing: Boolean,
    $threads: Boolean,
    $members: [],
    $member_updates: Boolean,
    $thread_member_lists: [],
};
//# sourceMappingURL=GuildSubscriptionsBulkSchema.js.map