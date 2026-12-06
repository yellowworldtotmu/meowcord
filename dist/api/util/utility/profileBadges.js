"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.directoryBadge = exports.DIRECTORY_STAFF_BADGE_ID = void 0;
exports.badgeDirectory = badgeDirectory;
exports.loadBadgeOwner = loadBadgeOwner;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const badgeSettings_1 = require("./badgeSettings");
const remoteBadges_1 = require("./remoteBadges");
exports.DIRECTORY_STAFF_BADGE_ID = 22;
const iconUrl = (icon) => `${(util_1.Config.get().cdn.endpointPublic || util_1.Config.get().api.endpointPublic || "").replace(/\/$/, "")}/badge-icons/${icon}.png`;
const directoryBadge = (badge, hidden) => ({
    badge_id: (0, badgeSettings_1.isStaffBadge)(badge) ? exports.DIRECTORY_STAFF_BADGE_ID : badge.id,
    name: badge.description,
    description: badge.description,
    owned: true,
    hidden,
    is_earnable: false,
    simple_icon_url: iconUrl(badge.icon),
    simple_icon_raster_url: iconUrl(badge.icon),
    link: badge.link ?? null,
    tiers: [],
    current_tier: null,
    next_tier: null,
    requirements: [],
    progress: [],
    obtained_at: null,
    tier_obtained_at: null,
});
exports.directoryBadge = directoryBadge;
async function badgeDirectory(user, includeHidden) {
    const { visible, hidden } = (0, badgeSettings_1.arrangeBadges)(await (0, remoteBadges_1.localProfileBadges)(user), (0, badgeSettings_1.badgeSettings)(user));
    return [...visible.map((badge) => (0, exports.directoryBadge)(badge, false)), ...(includeHidden ? hidden.map((badge) => (0, exports.directoryBadge)(badge, true)) : [])];
}
async function loadBadgeOwner(userId, viewerId) {
    const id = userId === "@me" ? viewerId : userId;
    if (!/^\d{1,20}$/.test(id))
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    const user = await database_1.User.findOne({
        where: { id },
        select: { id: true, badge_ids: true, federated_instance: true, pride_badges: true, account_preferences: true },
    });
    if (!user)
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    return { user, self: user.id === viewerId };
}
//# sourceMappingURL=profileBadges.js.map