import { Emoji, Role, Sticker } from "@spacebar/database";
import { PublicChannel } from "@spacebar/schemas";
export type CachedChannel = PublicChannel & {
    id: string;
    last_message_id?: string | null;
    last_pin_timestamp?: string;
    e2ee_enabled_at?: string | null;
    version?: string;
};
export interface GuildCacheEntry {
    channels: CachedChannel[];
    roles: Role[];
    emojis: Emoji[];
    stickers: Sticker[];
}
export declare function invalidateGuildCache(guild_id: string): void;
export declare function getGuildCache(guildIds: string[]): Promise<Map<string, GuildCacheEntry>>;
//# sourceMappingURL=GuildCache.d.ts.map