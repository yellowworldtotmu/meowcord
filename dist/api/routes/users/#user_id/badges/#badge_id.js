"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const profileBadges_1 = require("@spacebar/api/util/utility/profileBadges");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "One profile badge a user owns.",
}), async (req, res) => {
    const { user, self } = await (0, profileBadges_1.loadBadgeOwner)(req.params.user_id, req.user_id);
    const badge = (await (0, profileBadges_1.badgeDirectory)(user, self)).find((item) => String(item.badge_id) === req.params.badge_id);
    if (!badge)
        throw new HTTPError_1.HTTPError("Unknown badge", 404);
    res.json(badge);
});
exports.default = router;
//# sourceMappingURL=#badge_id.js.map