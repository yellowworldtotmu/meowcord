"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id, user_id } = req.params;
    const target = user_id === "@me" ? req.user_id : user_id;
    if (target !== req.user_id)
        await (0, util_1.requireJoinRequestModerator)(guild_id, req.user_id);
    const requests = await database_1.GuildJoinRequest.find({
        where: { guild_id, user_id: target, application_status: (0, typeorm_1.Not)("STARTED") },
        relations: { user: true, actioned_by: true },
        order: { id: "DESC" },
    });
    res.json(requests.map((request) => request.toJSON(target === req.user_id ? "self" : "moderator")));
});
exports.default = router;
//# sourceMappingURL=#user_id.js.map