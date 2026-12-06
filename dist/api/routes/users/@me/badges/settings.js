"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const badgeSettings_1 = require("@spacebar/api/util/utility/badgeSettings");
const profileBadges_1 = require("@spacebar/api/util/utility/profileBadges");
const remoteBadges_1 = require("@spacebar/api/util/utility/remoteBadges");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    description: "Reorder the badges on your profile and hide some of them. Staff badges always show first, and staff and pride badges can't be hidden.",
}), async (req, res) => {
    const { user } = await (0, profileBadges_1.loadBadgeOwner)(req.user_id, req.user_id);
    const settings = (0, badgeSettings_1.mergeBadgeSettings)((0, badgeSettings_1.badgeSettings)(user), await (0, remoteBadges_1.localProfileBadges)(user), req.body ?? {});
    await database_1.User.setAccountPreferences(user.id, { badge_settings: settings });
    res.json(settings);
});
exports.default = router;
//# sourceMappingURL=settings.js.map