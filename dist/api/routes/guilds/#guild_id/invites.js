"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "InviteListResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const invites = await database_1.Invite.find({
        where: { guild_id },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])), // TODO cleanup
    });
    await Promise.all(invites
        .filter((i) => i.isExpired())
        .map(async (i) => {
        await database_1.Invite.delete({ code: i.code });
    }));
    return res.json(invites.filter((i) => !i.isExpired()).map((x) => x.toMetadataJSON()));
});
exports.default = router;
//# sourceMappingURL=invites.js.map