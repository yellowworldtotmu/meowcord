"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const followers = await database_1.Webhook.find({
        where: { type: schemas_1.WebhookType.ChannelFollower, source_channel_id: channel_id },
        select: { id: true, guild_id: true },
    });
    const guildIds = [...new Set(followers.map((w) => w.guild_id).filter((id) => !!id))];
    const guilds = guildIds.length ? await database_1.Guild.find({ where: { id: (0, typeorm_1.In)(guildIds) }, select: { id: true, member_count: true } }) : [];
    const guildMembers = guilds.reduce((sum, g) => sum + (g.member_count ?? 0), 0);
    return res.json({
        channels_following: followers.length,
        guilds_following: guildIds.length,
        guild_members: guildMembers,
        users_seen_ever: guildMembers,
        subscribers_gained_since_last_post: 0,
        subscribers_lost_since_last_post: 0,
    });
});
exports.default = router;
//# sourceMappingURL=follower-stats.js.map