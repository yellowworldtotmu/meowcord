"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const channel = await database_1.Channel.findOne({
        where: { id: req.params.channel_id },
        relations: { recipients: true },
    });
    if (!channel || !channel.recipients?.some((r) => r.user_id === req.user_id))
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const others = channel.recipients.map((r) => r.user_id).filter((id) => id !== req.user_id);
    const bots = channel.type === schemas_1.ChannelType.DM && others.length ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(others), bot: true }, select: { id: true } }) : [];
    res.json(await (0, ApplicationCommands_1.buildCommandIndex)(bots.map((b) => b.id), { context: 1, integrationType: 0 }));
});
exports.default = router;
//# sourceMappingURL=application-command-index.js.map