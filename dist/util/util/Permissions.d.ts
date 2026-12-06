import { Channel, Guild, Member, Role, User } from "../../database/entities";
import { BitField, BitFieldResolvable } from "./BitField";
import { ChannelPermissionOverwrite } from "@spacebar/schemas";
export type PermissionResolvable = bigint | number | Permissions | PermissionResolvable[] | PermissionString;
type PermissionString = keyof typeof Permissions.FLAGS;
export declare class Permissions extends BitField {
    cache: PermissionCache;
    constructor(bits?: BitFieldResolvable);
    static FLAGS: {
        CREATE_INSTANT_INVITE: bigint;
        KICK_MEMBERS: bigint;
        BAN_MEMBERS: bigint;
        ADMINISTRATOR: bigint;
        MANAGE_CHANNELS: bigint;
        MANAGE_GUILD: bigint;
        ADD_REACTIONS: bigint;
        VIEW_AUDIT_LOG: bigint;
        PRIORITY_SPEAKER: bigint;
        STREAM: bigint;
        VIEW_CHANNEL: bigint;
        SEND_MESSAGES: bigint;
        SEND_TTS_MESSAGES: bigint;
        MANAGE_MESSAGES: bigint;
        EMBED_LINKS: bigint;
        ATTACH_FILES: bigint;
        READ_MESSAGE_HISTORY: bigint;
        MENTION_EVERYONE: bigint;
        USE_EXTERNAL_EMOJIS: bigint;
        VIEW_GUILD_INSIGHTS: bigint;
        CONNECT: bigint;
        SPEAK: bigint;
        MUTE_MEMBERS: bigint;
        DEAFEN_MEMBERS: bigint;
        MOVE_MEMBERS: bigint;
        USE_VAD: bigint;
        CHANGE_NICKNAME: bigint;
        MANAGE_NICKNAMES: bigint;
        MANAGE_ROLES: bigint;
        MANAGE_WEBHOOKS: bigint;
        MANAGE_EMOJIS_AND_STICKERS: bigint;
        USE_APPLICATION_COMMANDS: bigint;
        REQUEST_TO_SPEAK: bigint;
        MANAGE_EVENTS: bigint;
        MANAGE_THREADS: bigint;
        CREATE_PUBLIC_THREADS: bigint;
        CREATE_PRIVATE_THREADS: bigint;
        USE_EXTERNAL_STICKERS: bigint;
        SEND_MESSAGES_IN_THREADS: bigint;
        USE_EMBEDDED_ACTIVITIES: bigint;
        MODERATE_MEMBERS: bigint;
        VIEW_CREATOR_MONETIZATION_ANALYTICS: bigint;
        USE_SOUNDBOARD: bigint;
        CREATE_GUILD_EXPRESSIONS: bigint;
        CREATE_EVENTS: bigint;
        USE_EXTERNAL_SOUNDS: bigint;
        SEND_VOICE_MESSAGES: bigint;
        DEPRECATED_USE_CLYDE_AI: bigint;
        SET_VOICE_CHANNEL_STATUS: bigint;
        SEND_POLLS: bigint;
        USE_EXTERNAL_APPS: bigint;
        UNUSED_13: bigint;
        BYPASS_SLOWMODE: bigint;
    };
    static ALL_PERMISSIONS: bigint;
    static ELEVATED_PERMISSIONS: bigint;
    any(permission: PermissionResolvable, checkAdmin?: boolean): boolean;
    /**
     * Checks whether the bitfield has a permission, or multiple permissions.
     */
    has(permission: PermissionResolvable, checkAdmin?: boolean): boolean;
    /**
     * Checks whether the bitfield has a permission, or multiple permissions, but throws an Error if user fails to match auth criteria.
     */
    hasThrow(permission: PermissionResolvable): boolean;
    hasWithMfa(permission: PermissionResolvable): boolean;
    mfaSatisfied(permission?: PermissionResolvable): boolean;
    assertMfa(permission?: PermissionResolvable): void;
    overwriteChannel(overwrites: ChannelPermissionOverwrite[]): Permissions;
    static channelPermission(overwrites: ChannelPermissionOverwrite[], init?: bigint, everyoneId?: string): bigint;
    static rolePermission(roles: Role[]): bigint;
    static finalPermission({ user, guild, channel, }: {
        user: {
            id: string;
            roles: string[];
            communication_disabled_until: Date | null;
            flags: number;
        };
        guild: {
            id: string;
            owner_id: string;
            roles: Role[];
        };
        channel?: {
            overwrites?: ChannelPermissionOverwrite[];
            recipient_ids?: string[] | null;
            owner_id?: string;
        };
    }): Permissions;
    static NONE: Permissions;
    static TIMED_OUT_MASK: Permissions;
    static AUTOMOD_QUARANTINE_MEMBER_FLAGS: number;
    static QUARANTINED_MASK: Permissions;
    static DEFAULT_DM_PERMISSIONS: Permissions;
    static ALL: Permissions;
}
export type PermissionCache = {
    channel?: Channel | undefined;
    member?: Member | undefined;
    guild?: Guild | undefined;
    guild_id?: string;
    roles?: Role[] | undefined;
    user_id?: string;
    user?: Pick<User, "id" | "flags" | "mfa_enabled" | "bot"> | undefined;
    mfa_enabled?: boolean;
    mask?: bigint;
};
export declare function getPermission(user_id?: string, guild_id?: string | Guild, channel_id?: string | Channel, opts?: {
    guild_select?: (keyof Guild)[];
    guild_relations?: string[];
    channel_select?: (keyof Channel)[];
    channel_relations?: string[];
    member_select?: (keyof Member)[];
    member_relations?: string[];
    user?: Pick<User, "id" | "flags" | "mfa_enabled" | "bot">;
    member?: Member;
}): Promise<Permissions>;
export declare function getGuildPermissions(guild_id: string, user_ids: string[]): Promise<Map<string, Permissions>>;
export {};
//# sourceMappingURL=Permissions.d.ts.map