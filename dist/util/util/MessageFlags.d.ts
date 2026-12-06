import { BitField } from "./BitField";
export declare class MessageFlags extends BitField {
    static FLAGS: {
        CROSSPOSTED: bigint;
        IS_CROSSPOST: bigint;
        SUPPRESS_EMBEDS: bigint;
        SOURCE_MESSAGE_DELETED: bigint;
        URGENT: bigint;
        HAS_THREAD: bigint;
        EPHEMERAL: bigint;
        LOADING: bigint;
        FAILED_TO_MENTION_SOME_ROLES_IN_THREAD: bigint;
        GUILD_FEED_HIDDEN: bigint;
        SHOULD_SHOW_LINK_NOT_DISCORD_WARNING: bigint;
        SUPPRESS_NOTIFICATIONS: bigint;
        IS_VOICE_MESSAGE: bigint;
        HAS_SNAPSHOT: bigint;
        IS_COMPONENTS_V2: bigint;
        SENT_BY_SOCIAL_LAYER_INTEGRATION: bigint;
    };
    static WEBHOOK_SETTABLE: number;
    static USER_SETTABLE: number;
    static settable(requested: number | null | undefined, allowed: number, forward?: boolean): number;
}
//# sourceMappingURL=MessageFlags.d.ts.map