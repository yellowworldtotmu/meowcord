"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const profileBadges_1 = require("@spacebar/api/util/utility/profileBadges");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "The profile badges a user owns, in their display order. Your own list also has the badges you hid, marked hidden.",
}), async (req, res) => {
    const { user, self } = await (0, profileBadges_1.loadBadgeOwner)(req.params.user_id, req.user_id);
    res.json({ badges: await (0, profileBadges_1.badgeDirectory)(user, self) });
});
exports.default = router;
//# sourceMappingURL=index.js.map