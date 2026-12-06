"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "InviteCreateSchema",
    permission: "CREATE_INSTANT_INVITE",
    right: "CREATE_INVITES",
    responses: {
        201: {
            body: "Invite",
        },
        404: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { user_id } = req;
    const body = req.body;
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        select: { id: true, name: true, type: true, guild_id: true },
    });
    if (channel.type === schemas_1.ChannelType.GUILD_CATEGORY || channel.isThread() || channel.type === schemas_1.ChannelType.DM)
        throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    if (channel.type === schemas_1.ChannelType.GROUP_DM) {
        if (!(await database_1.Recipient.exists({ where: { channel_id, user_id } })))
            throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
        const max_age = Math.min(604800, Math.max(1, body.max_age ?? 86400));
        const invite = await database_1.Invite.create({
            code: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 8),
            temporary: false,
            uses: 0,
            max_uses: 0,
            max_age,
            expires_at: new Date(max_age * 1000 + Date.now()),
            created_at: new Date(),
            channel_id,
            inviter_id: user_id,
            flags: 0,
        }).save();
        const created = await database_1.Invite.findOneOrFail({
            where: { code: invite.code },
            relations: { inviter: true, channel: true },
        });
        await created.loadGroupRecipients();
        return res.status(201).send(created.toMetadataJSON());
    }
    if (!channel.guild_id) {
        throw new HTTPError_1.HTTPError("This channel doesn't exist", 404);
    }
    const { guild_id } = channel;
    if ((body.flags ?? 0) & 8)
        req.permission?.hasThrow("KICK_MEMBERS");
    const max_age = Math.max(0, body.max_age ?? 86400);
    const expires_at = max_age == 0 ? undefined : new Date(max_age * 1000 + Date.now());
    const invite = await database_1.Invite.create({
        code: extensions_1.Random.getString("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", 6),
        temporary: body.temporary ?? false,
        uses: 0,
        max_uses: body.max_uses ? Math.max(0, body.max_uses) : 0,
        max_age,
        expires_at,
        created_at: new Date(),
        guild_id,
        channel_id: channel_id,
        inviter_id: user_id,
        flags: body.flags ?? 0,
    }).save();
    const data = (await database_1.Invite.findOneOrFail({
        where: { code: invite.code },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])),
    })).toMetadataJSON();
    await database_1.AuditLog.log({
        guild_id,
        user_id,
        action_type: schemas_1.AuditLogEvents.INVITE_CREATE,
        target_id: null,
        changes: database_1.AuditLog.diff({}, { ...data, inviter_id: user_id, channel_id }, ["code", "channel_id", "inviter_id", "uses", "max_uses", "max_age", "temporary", "flags"]),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.emitEvent)({
        event: "INVITE_CREATE",
        data: { ...data, channel_id },
        guild_id,
    });
    res.status(201).send(data);
});
router.get("/", (0, middlewares_1.route)({
    permission: "MANAGE_CHANNELS",
    responses: {
        200: {
            body: "InviteListResponse",
        },
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (channel.type === schemas_1.ChannelType.GROUP_DM) {
        const invites = await database_1.Invite.find({
            where: { channel_id },
            relations: { inviter: true, channel: true },
        });
        const live = invites.filter((x) => !x.isExpired());
        await Promise.all(live.map((x) => x.loadGroupRecipients()));
        return res.status(200).send(live.map((x) => x.toMetadataJSON()));
    }
    if (!channel.guild_id) {
        throw new HTTPError_1.HTTPError("This channel doesn't exist", 404);
    }
    const { guild_id } = channel;
    const invites = (await database_1.Invite.find({
        where: { guild_id, channel_id },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])), //TODO: cleanup
    })).map((x) => x.toMetadataJSON());
    res.status(200).send(invites);
});
exports.default = router;
//# sourceMappingURL=invites.js.map