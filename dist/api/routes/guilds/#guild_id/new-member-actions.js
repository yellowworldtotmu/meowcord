"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
const homeSettings = (guild_id) => database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, home_settings: true } });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const [guild, member] = await Promise.all([
        homeSettings(guild_id),
        database_1.Member.findOne({ where: { id: req.user_id, guild_id }, select: { index: true, id: true, completed_new_member_actions: true } }),
    ]);
    if (!member)
        throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
    const actions = new Set((guild.home_settings?.new_member_actions ?? []).map((action) => action.channel_id));
    const completed = (member.completed_new_member_actions ?? []).filter((channel_id) => actions.has(channel_id));
    res.json({ channel_actions: Object.fromEntries(completed.map((channel_id) => [channel_id, { completed: true }])) });
});
router.patch("/:channel_id", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id, channel_id } = req.params;
    const body = (req.body ?? {});
    const caps = (0, fieldCaps_1.fieldCaps)();
    (0, fieldCaps_1.emojiCaps)(caps, "emoji", body.emoji);
    caps.text("icon", body.icon, 64);
    caps.check();
    const guild = await homeSettings(guild_id);
    const actions = guild.home_settings?.new_member_actions ?? [];
    const action = actions.find((item) => item.channel_id === channel_id);
    if (!guild.home_settings || !action)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    if (body.emoji !== undefined) {
        action.emoji = body.emoji;
        action.icon = null;
    }
    else if (body.icon !== undefined) {
        action.icon = body.icon;
        action.emoji = null;
    }
    await database_1.Guild.update({ id: guild_id }, { home_settings: guild.home_settings });
    res.json(action);
});
exports.default = router;
//# sourceMappingURL=new-member-actions.js.map