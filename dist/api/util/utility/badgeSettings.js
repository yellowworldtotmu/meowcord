"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.badgeSettings = exports.isStaffBadge = exports.MAX_BADGE_SETTING_IDS = void 0;
exports.arrangeBadges = arrangeBadges;
exports.mergeBadgeSettings = mergeBadgeSettings;
const util_1 = require("@spacebar/util");
const prideBadges_1 = require("./prideBadges");
const staffBadge_1 = require("./staffBadge");
exports.MAX_BADGE_SETTING_IDS = 256;
const isStaffBadge = (badge) => badge.id === staffBadge_1.STAFF_BADGE_ID || badge.id.startsWith("staff-role-");
exports.isStaffBadge = isStaffBadge;
const prideBadgeIds = new Set(prideBadges_1.PRIDE_BADGES.map((badge) => badge.id));
const isHideable = (badge) => !(0, exports.isStaffBadge)(badge) && !prideBadgeIds.has(badge.id);
const badgeSettings = (user) => ({
    display_order: user.account_preferences?.badge_settings?.display_order ?? [],
    hidden_badges: user.account_preferences?.badge_settings?.hidden_badges ?? [],
});
exports.badgeSettings = badgeSettings;
function arrangeBadges(badges, settings) {
    const hidden = new Set(settings.hidden_badges.filter((id) => isHideable({ id })));
    const position = new Map(settings.display_order.map((id, index) => [id, index]));
    const rank = (badge, index) => position.get(badge.id) ?? settings.display_order.length + index;
    const ordered = badges
        .filter((badge) => !(0, exports.isStaffBadge)(badge))
        .map((badge, index) => ({ badge, rank: rank(badge, index) }))
        .sort((a, b) => a.rank - b.rank)
        .map(({ badge }) => badge);
    return {
        visible: [...badges.filter(exports.isStaffBadge), ...ordered.filter((badge) => !hidden.has(badge.id))],
        hidden: ordered.filter((badge) => hidden.has(badge.id)),
    };
}
const settingIds = (value, field) => {
    if (value === undefined)
        return undefined;
    if (!Array.isArray(value) || value.length > exports.MAX_BADGE_SETTING_IDS || !value.every((id) => (typeof id === "string" && /^[\w-]{1,64}$/.test(id)) || Number.isSafeInteger(id)))
        throw (0, util_1.FieldErrors)({ [field]: { code: "BASE_TYPE_BAD_FORMAT", message: `Must be a list of at most ${exports.MAX_BADGE_SETTING_IDS} badge ids` } });
    return [...new Set(value.map(String))];
};
function mergeBadgeSettings(current, owned, body) {
    const display_order = settingIds(body.display_order, "display_order") ?? current.display_order;
    const hidden_badges = settingIds(body.hidden_badges, "hidden_badges") ?? current.hidden_badges;
    const arrangeable = new Set(owned.filter((badge) => !(0, exports.isStaffBadge)(badge)).map((badge) => badge.id));
    return {
        display_order: display_order.filter((id) => arrangeable.has(id)),
        hidden_badges: hidden_badges.filter((id) => arrangeable.has(id) && isHideable({ id })),
    };
}
//# sourceMappingURL=badgeSettings.js.map