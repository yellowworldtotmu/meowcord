"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    description: "Lift an IP ban, together with the bans it propagated to accounts that used the address",
    responses: { 204: {} },
}), async (req, res) => {
    const id = req.params.ban_id;
    if (!/^\d{1,20}$/.test(id))
        throw new HTTPError_1.HTTPError("Unknown IP ban", 404);
    const { bans, spread } = await (0, index_1.liftIpBans)([id]);
    if (!bans.length)
        throw new HTTPError_1.HTTPError("Unknown IP ban", 404);
    console.log(`[Admin] User ${req.user_id} lifted the ban on IP ${bans[0].ip_address} and ${spread} ban(s) it propagated`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#ban_id.js.map