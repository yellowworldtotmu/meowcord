import { Guild } from "@spacebar/database";
export interface GuildTagChanges {
    tag?: string | null;
    badge?: number | null;
    badge_color_primary?: string | null;
    badge_color_secondary?: string | null;
}
/**
 * Applies server tag changes to a guild's profile (not saved). `unrestricted` skips the tag length/character rules. Returns whether anything tag-related was in the
 * request, in which case the caller saves the guild and then calls syncTagAdopters.
 */
export declare function applyGuildTag(guild: Guild, changes: GuildTagChanges, { unrestricted }?: {
    unrestricted?: boolean;
}): boolean;
export declare function syncTagAdopters(guild: Guild): Promise<void>;
//# sourceMappingURL=guildTag.d.ts.map