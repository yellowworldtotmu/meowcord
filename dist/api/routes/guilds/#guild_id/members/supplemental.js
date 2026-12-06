"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: {},
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const user_ids = (req.body?.user_ids ?? []).slice(0, 200);
    if (!user_ids.length)
        return res.json([]);
    const members = await database_1.Member.find({
        where: { guild_id, id: (0, typeorm_1.In)(user_ids) },
        select: { id: true },
    });
    res.json(members.map(({ id }) => ({
        user_id: id,
        source_invite_code: null,
        join_source_type: 0,
        inviter_id: null,
        integration_type: null,
    })));
});
exports.default = router;
//# sourceMappingURL=supplemental.js.map