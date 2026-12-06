import { BitField, BitFieldResolvable } from "@spacebar/util";
export type CapabilityResolvable = BitFieldResolvable | CapabilityString;
type CapabilityString = keyof typeof Capabilities.FLAGS;
export declare class Capabilities extends BitField {
    static FLAGS: {
        LAZY_USER_NOTES: bigint;
        NO_AFFINE_USER_IDS: bigint;
        VERSIONED_READ_STATES: bigint;
        VERSIONED_USER_GUILD_SETTINGS: bigint;
        DEDUPLICATE_USER_OBJECTS: bigint;
        PRIORITIZED_READY_PAYLOAD: bigint;
        MULTIPLE_GUILD_EXPERIMENT_POPULATIONS: bigint;
        NON_CHANNEL_READ_STATES: bigint;
        AUTH_TOKEN_REFRESH: bigint;
        USER_SETTINGS_PROTO: bigint;
        CLIENT_STATE_V2: bigint;
        PASSIVE_GUILD_UPDATE: bigint;
        AUTO_CALL_CONNECT: bigint;
        DEBOUNCE_MESSAGE_REACTIONS: bigint;
        PASSIVE_GUILD_UPDATE_V2: bigint;
        AUTO_LOBBY_CONNECT: bigint;
    };
    any: (capability: CapabilityResolvable) => boolean;
    has: (capability: CapabilityResolvable) => boolean;
}
export {};
//# sourceMappingURL=Capabilities.d.ts.map