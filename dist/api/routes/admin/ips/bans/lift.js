"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminIpBanLiftSchema",
    description: "Lift up to 100 IP bans at once, each together with the bans it spread. The response lists the lifted bans with their addresses and reasons, the ids that matched no address ban and how many spread bans went with them.",
}), async (req, res) => {
    const body = req.body;
    const { bans, spread } = await (0, index_1.liftIpBans)(body.ban_ids.map(String));
    const lifted = new Set(bans.map((ban) => String(ban.id)));
    console.log(`[Admin] User ${req.user_id} lifted ${bans.length} IP ban(s) and ${spread} ban(s) they propagated`);
    res.json({
        lifted: bans.map(index_1.serializeBan),
        missing: [...new Set(body.ban_ids.map(String))].filter((id) => !lifted.has(id)),
        spread_lifted: spread,
    });
});
exports.default = router;
//# sourceMappingURL=lift.js.map