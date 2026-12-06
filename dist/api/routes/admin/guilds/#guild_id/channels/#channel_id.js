"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminChannelUpdateSchema",
    description: "Edit channel details in any server",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: req.params.channel_id, guild_id },
    });
    const body = req.body;
    if (body.name !== undefined && !body.name.trim())
        throw new HTTPError_1.HTTPError("Enter a channel name", 400);
    if (body.parent_id) {
        if (channel.type === schemas_1.ChannelType.GUILD_CATEGORY)
            throw new HTTPError_1.HTTPError("A category cannot have a parent", 400);
        await database_1.Channel.findOneOrFail({
            where: { id: body.parent_id, guild_id, type: schemas_1.ChannelType.GUILD_CATEGORY },
            select: { id: true },
        });
    }
    const before = { ...channel };
    channel.assign({ ...body, ...(body.name !== undefined ? { name: body.name.trim() } : {}) });
    await channel.save();
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.CHANNEL_UPDATE,
        target_id: channel.id,
        changes: database_1.AuditLog.diff(before, channel, Object.keys(body)),
    });
    await (0, util_1.emitEvent)({
        event: "CHANNEL_UPDATE",
        guild_id,
        channel_id: channel.id,
        data: channel.toJSON(),
    });
    res.json(channel.toJSON());
});
exports.default = router;
//# sourceMappingURL=#channel_id.js.map