"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const permission = await (0, util_1.getPermission)(req.user_id, guild_id);
    const channels = await database_1.Channel.find({
        where: { guild_id, type: schemas_1.ChannelType.GUILD_TEXT, last_message_id: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
        select: { id: true, last_message_id: true, permission_overwrites: true },
    });
    res.json(channels
        .filter((channel) => permission.has("ADMINISTRATOR") || permission.overwriteChannel(channel.permission_overwrites ?? []).has("VIEW_CHANNEL"))
        .sort((a, b) => (BigInt(b.last_message_id) > BigInt(a.last_message_id) ? 1 : -1))
        .slice(0, 10)
        .map((channel) => channel.id));
});
exports.default = router;
//# sourceMappingURL=top-read-channels.js.map