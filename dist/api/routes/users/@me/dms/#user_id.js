"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: { body: "DmChannelDTO" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { user_id } = req.params;
    if (!/^\d{1,20}$/.test(user_id) || user_id === req.user_id)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const found = await database_1.Channel.createQueryBuilder("channel")
        .select("channel.id")
        .innerJoin("channel.recipients", "mine", "mine.user_id = :me", { me: req.user_id })
        .innerJoin("channel.recipients", "theirs", "theirs.user_id = :them", { them: user_id })
        .where("channel.type = :type", { type: schemas_1.ChannelType.DM })
        .getOne();
    if (!found)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const channel = await database_1.Channel.findOneOrFail({ where: { id: found.id }, relations: { recipients: true } });
    res.json(await util_1.DmChannelDTO.from(channel, [req.user_id]));
});
exports.default = router;
//# sourceMappingURL=#user_id.js.map