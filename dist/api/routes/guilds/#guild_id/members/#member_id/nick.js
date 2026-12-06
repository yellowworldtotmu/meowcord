"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    requestBody: "MemberNickChangeSchema",
    responses: {
        200: {
            body: "PublicMember",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const member_id = req.params.member_id === "@me" ? req.user_id : req.params.member_id;
    const perms = await (0, util_2.getPermission)(req.user_id, guild_id);
    if (member_id === req.user_id)
        perms.hasThrow("CHANGE_NICKNAME");
    else {
        perms.hasThrow("MANAGE_NICKNAMES");
        await (0, util_1.assertOutranks)(guild_id, req.user_id, member_id);
    }
    await database_1.Member.changeNickname(member_id, guild_id, req.body.nick);
    const member = await database_1.Member.findOne({
        where: { id: member_id, guild_id },
        relations: { roles: true },
    });
    res.send(member?.toPublicMember());
});
exports.default = router;
//# sourceMappingURL=nick.js.map