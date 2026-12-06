import { BitField } from "./BitField";
export declare class ChannelFlags extends BitField {
    static FLAGS: {
        GUILD_FEED_REMOVED: bigint;
        PINNED: bigint;
        ACTIVE_CHANNELS_REMOVED: bigint;
        REQUIRE_TAG: bigint;
        IS_SPAM: bigint;
        IS_GUILD_RESOURCE_CHANNEL: bigint;
        CLYDE_AI: bigint;
        IS_SCHEDULED_FOR_DELETION: bigint;
        SUMMARIES_DISABLED: bigint;
        IS_ROLE_SUBSCRIPTION_TEMPLATE_PREVIEW_CHANNEL: bigint;
        IS_BROADCASTING: bigint;
        HIDE_MEDIA_DOWNLOAD_OPTIONS: bigint;
        IS_JOIN_REQUEST_INTERVIEW_CHANNEL: bigint;
        OBFUSCATED: bigint;
        IS_MODERATOR_REPORT_CHANNEL: bigint;
    };
    static USER_SETTABLE: number;
    static settable(current: number, requested: number, allowed: number): number;
}
//# sourceMappingURL=ChannelFlags.d.ts.map