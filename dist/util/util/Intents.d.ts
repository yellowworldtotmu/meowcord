import { BitField } from "./BitField";
export declare class Intents extends BitField {
    static FLAGS: {
        GUILDS: bigint;
        GUILD_MEMBERS: bigint;
        GUILD_MODERATION: bigint;
        GUILD_EXPRESSIONS: bigint;
        GUILD_INTEGRATIONS: bigint;
        GUILD_WEBHOOKS: bigint;
        GUILD_INVITES: bigint;
        GUILD_VOICE_STATES: bigint;
        GUILD_PRESENCES: bigint;
        GUILD_MESSAGES: bigint;
        GUILD_MESSAGE_REACTIONS: bigint;
        GUILD_MESSAGE_TYPING: bigint;
        DIRECT_MESSAGES: bigint;
        DIRECT_MESSAGE_REACTIONS: bigint;
        DIRECT_MESSAGE_TYPING: bigint;
        GUILD_MESSAGES_CONTENT: bigint;
        AUTO_MODERATION_CONFIGURATION: bigint;
        AUTO_MODERATION_EXECUTION: bigint;
    };
    static ERKINALP_FLAGS: {
        LIVE_MESSAGE_COMPOSITION: bigint;
        GUILD_ROUTES: bigint;
        DIRECT_MESSAGES_THREADS: bigint;
        JUMBO_EVENTS: bigint;
        LOBBIES: bigint;
        INSTANCE_ROUTES: bigint;
        INSTANCE_GUILD_CHANGES: bigint;
        INSTANCE_POLICY_UPDATES: bigint;
        INSTANCE_USER_UPDATES: bigint;
    };
    static PRIVILEGED_FLAGS: BitField;
    static INTENT_TO_EVENTS_MAP: {
        15: never[];
        20: string[];
        21: string[];
    };
    static GUILD_INTENT_TO_EVENTS_MAP: {
        0: string[];
        1: string[];
        2: string[];
        3: string[];
        4: string[];
        5: string[];
        6: string[];
        7: string[];
        8: string[];
        9: string[];
        10: string[];
        11: string[];
        16: string[];
        24: string[];
    };
    static DM_INTENT_TO_EVENTS_MAP: {
        12: string[];
        13: string[];
        14: string[];
        25: string[];
    };
}
//# sourceMappingURL=Intents.d.ts.map