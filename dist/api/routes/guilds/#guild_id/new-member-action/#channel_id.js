"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const STARTED_HOME_ACTIONS = 1 << 5;
const COMPLETED_HOME_ACTIONS = 1 << 6;
router.post("/", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { guild_id, channel_id } = req.params;
    const [guild, member] = await Promise.all([
        database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, home_settings: true } }),
        database_1.Member.findOne({ where: { id: req.user_id, guild_id }, select: { index: true, id: true, guild_id: true, flags: true, completed_new_member_actions: true } }),
    ]);
    if (!member)
        throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
    const actions = (guild.home_settings?.new_member_actions ?? []).map((action) => action.channel_id);
    if (!actions.includes(channel_id))
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const completed = [...new Set([...(member.completed_new_member_actions ?? []).filter((id) => actions.includes(id)), channel_id])];
    const flags = ((member.flags ?? 0) | STARTED_HOME_ACTIONS | (actions.every((id) => completed.includes(id)) ? COMPLETED_HOME_ACTIONS : 0)) >>> 0;
    if (completed.length === member.completed_new_member_actions?.length && flags === member.flags)
        return res.sendStatus(204);
    await database_1.Member.update({ index: member.index }, { completed_new_member_actions: completed, flags });
    if (flags !== member.flags) {
        const updated = await database_1.Member.findOneOrFail({ where: { index: member.index }, relations: { roles: true, user: true } });
        await (0, util_1.emitEvent)({
            event: "GUILD_MEMBER_UPDATE",
            guild_id,
            data: {
                ...updated.toPublicMember(),
                guild_id,
                user: updated.user.toPublicUser(),
                roles: updated.roles.map((role) => role.id).filter((id) => id !== guild_id),
            },
        });
    }
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#channel_id.js.map