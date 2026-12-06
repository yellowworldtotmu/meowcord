"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    description: "Lift an instance ban on an account, together with the address and browser bans it spread to",
    responses: { 204: {} },
}), async (req, res) => {
    const { user_id, ban_id } = req.params;
    if (!/^\d{1,20}$/.test(ban_id) || !/^\d{1,20}$/.test(user_id))
        throw new HTTPError_1.HTTPError("Unknown instance ban", 404);
    const ban = await database_1.InstanceBan.findOne({ where: { id: ban_id, user_id } });
    if (!ban)
        throw new HTTPError_1.HTTPError("Unknown instance ban", 404);
    const spread = await database_1.InstanceBan.delete({ origin_instance_ban_id: ban.id, is_from_other_instance_ban: true });
    await database_1.InstanceBan.delete({ id: ban.id });
    console.log(`[Admin] User ${req.user_id} lifted instance ban ${ban.id} on ${user_id} and ${spread.affected ?? 0} ban(s) it spread to`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#ban_id.js.map