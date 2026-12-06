"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasAdminPanelAccess = exports.STAFF_BADGE_ID = exports.ADMIN_PANEL_RIGHTS = void 0;
exports.ensureStaffBadge = ensureStaffBadge;
exports.syncStaffBadge = syncStaffBadge;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
exports.ADMIN_PANEL_RIGHTS = [
    "OPERATOR",
    "MANAGE_USERS",
    "MANAGE_GUILDS",
    "VIEW_USERS",
    "MODERATE_USERS",
    "VIEW_MODERATION",
    "SUPPORT_USERS",
    "MANAGE_STAFF",
    "VIEW_AUDIT_LOG",
];
// fixed so the badge can be found again; snowflakes never get this low. Its text and icon stay editable
exports.STAFF_BADGE_ID = "1";
const STAFF_BADGE_ICON = "5e74e9b61934fc1f67c65515d1f7e60d"; // discord's staff badge
const hasAdminPanelAccess = (rights) => new util_1.Rights(BigInt(rights ?? 0)).any([...exports.ADMIN_PANEL_RIGHTS]);
exports.hasAdminPanelAccess = hasAdminPanelAccess;
async function ensureStaffBadge() {
    const existing = await database_1.Badge.findOne({ where: { id: exports.STAFF_BADGE_ID } });
    if (existing)
        return existing;
    return database_1.Badge.create({
        id: exports.STAFF_BADGE_ID,
        description: `${util_1.Config.get().general.instanceName} Staff`,
        icon: STAFF_BADGE_ICON,
    }).save();
}
// gaining admin access hands out the staff badge, losing all of it takes the badge away
async function syncStaffBadge(user, hadAccess) {
    const hasAccess = (0, exports.hasAdminPanelAccess)(user.rights);
    const badges = user.badge_ids ?? [];
    if (hasAccess && !hadAccess && !badges.includes(exports.STAFF_BADGE_ID)) {
        await ensureStaffBadge();
        user.badge_ids = [exports.STAFF_BADGE_ID, ...badges];
    }
    else if (!hasAccess && hadAccess)
        user.badge_ids = badges.filter((id) => id !== exports.STAFF_BADGE_ID);
}
//# sourceMappingURL=staffBadge.js.map