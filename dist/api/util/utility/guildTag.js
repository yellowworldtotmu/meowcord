"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyGuildTag = applyGuildTag;
exports.syncTagAdopters = syncTagAdopters;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
/**
 * Applies server tag changes to a guild's profile (not saved). `unrestricted` skips the tag length/character rules. Returns whether anything tag-related was in the
 * request, in which case the caller saves the guild and then calls syncTagAdopters.
 */
function applyGuildTag(guild, changes, { unrestricted = false } = {}) {
    const profile = { ...(guild.profile ?? {}) };
    if (changes.tag !== undefined) {
        // instance staff may set any tag (unrestricted); everyone else gets discord's 2-4 letters or numbers
        if (changes.tag !== null && !unrestricted && !/^[\p{L}\p{N}]{2,4}$/u.test(changes.tag))
            throw new HTTPError_1.HTTPError("Tag must be 2 to 4 letters or numbers", 400);
        profile.tag = changes.tag;
    }
    if (changes.badge !== undefined) {
        // staff-only badges come from the admin panel; a server that has one keeps it through its owner's other edits
        if (!unrestricted && changes.badge !== profile.badge && (0, util_1.isStaffOnlyClanBadge)(changes.badge))
            throw new HTTPError_1.HTTPError("Only instance staff can give a server this badge", 403);
        profile.badge = changes.badge;
    }
    // "" and null both mean the badge's own colours; store null so clients never get an invalid colour back
    if (changes.badge_color_primary !== undefined)
        profile.badge_color_primary = (changes.badge_color_primary || null);
    if (changes.badge_color_secondary !== undefined)
        profile.badge_color_secondary = (changes.badge_color_secondary || null);
    // the hash is what badge image urls are keyed on, so it changes whenever the badge would look different
    if (changes.badge !== undefined || changes.badge_color_primary !== undefined || changes.badge_color_secondary !== undefined)
        profile.badge_hash = node_crypto_1.default.createHash("md5").update(`${profile.badge}:${profile.badge_color_primary}:${profile.badge_color_secondary}`).digest("hex");
    guild.profile = profile;
    return Object.values(changes).some((v) => v !== undefined);
}
// everyone wearing this guild's tag gets the new tag and badge (or loses it if the tag was removed)
async function syncTagAdopters(guild) {
    const profile = guild.profile ?? {};
    const adopters = await database_1.User.find({
        where: {
            primary_guild: (0, typeorm_1.Raw)((alias) => `${alias} ->> 'identity_guild_id' = :guild_id`, {
                guild_id: guild.id,
            }),
        },
    });
    for (const user of adopters) {
        user.primary_guild = profile.tag
            ? {
                identity_guild_id: guild.id,
                identity_enabled: user.primary_guild?.identity_enabled ?? true,
                tag: profile.tag,
                badge: profile.badge_hash ?? null,
            }
            : { identity_guild_id: guild.id, identity_enabled: false, tag: null, badge: null };
        await user.save();
    }
}
//# sourceMappingURL=guildTag.js.map