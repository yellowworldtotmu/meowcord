"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// discord prefixes this route with /delete instead of using the delete method
// docs are wrong https://discord.com/developers/docs/resources/guild#delete-guild
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        401: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { owner_id: true },
    });
    if (guild.owner_id !== req.user_id)
        throw new HTTPError_1.HTTPError("You are not the owner of this guild", 401);
    await Promise.all([
        database_1.Guild.delete({ id: guild_id }), // this will also delete all guild related data
        (0, util_2.dropGuildTags)(guild_id),
        (0, util_2.emitEvent)({
            event: "GUILD_DELETE",
            data: {
                id: guild_id,
            },
            guild_id: guild_id,
        }),
    ]);
    void (0, util_1.purgeDeletedChannels)();
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=delete.js.map