"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const request = await (0, util_2.findJoinRequest)({ guild_id, user_id: req.user_id });
    if (!request)
        throw util_2.UNKNOWN_JOIN_REQUEST;
    res.json(request.toJSON("self"));
});
router.get("/cooldown", (0, middlewares_1.route)({}), async (req, res) => {
    res.json({ cooldown: 0 });
});
router.put("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
        select: { id: true, features: true, member_verification: true },
    });
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    if (await database_1.Ban.exists({ where: { guild_id, user_id: req.user_id } }))
        throw util_1.DiscordApiErrors.USER_BANNED;
    if ((0, util_2.isApplyGuild)(guild.features))
        return res.json((await (0, util_2.submitJoinRequest)(guild, req.user_id, body.form_fields)).toJSON("self"));
    const member = await database_1.Member.findOneOrFail({
        where: { id: req.user_id, guild_id },
        relations: { roles: true, user: true },
    });
    member.pending = false;
    await member.save();
    await (0, util_1.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data: {
            ...member.toPublicMember(),
            guild_id,
            user: member.user.toPublicUser(),
            roles: member.roles.map((role) => role.id).filter((id) => id !== guild_id),
        },
    });
    const id = util_1.Snowflake.generate();
    res.json({
        id,
        join_request_id: id,
        created_at: new Date().toISOString(),
        application_status: "APPROVED",
        guild_id,
        form_responses: body.form_fields ?? guild.member_verification?.form_fields ?? [],
        last_seen: null,
        actioned_at: id,
        actioned_by_user: null,
        rejection_reason: null,
        user_id: req.user_id,
        user: member.user.toPublicUser(),
        interview_channel_id: null,
    });
});
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const existing = await (0, util_2.findJoinRequest)({ guild_id, user_id: req.user_id });
    if (!existing)
        throw util_2.UNKNOWN_JOIN_REQUEST;
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, features: true },
    });
    if (!(0, util_2.isApplyGuild)(guild.features)) {
        await (0, util_2.deleteJoinRequest)(existing);
        return res.sendStatus(204);
    }
    res.json((await (0, util_2.startJoinRequest)(guild_id, req.user_id, true)).toJSON("self"));
});
router.post("/ack", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    await (0, util_2.ackJoinRequest)(guild_id, req.user_id);
    res.sendStatus(204);
});
router.delete("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const existing = await (0, util_2.findJoinRequest)({ guild_id, user_id: req.user_id });
    if (existing)
        await (0, util_2.deleteJoinRequest)(existing);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=@me.js.map