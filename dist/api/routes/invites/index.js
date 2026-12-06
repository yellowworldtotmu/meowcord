"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
async function joinGroupDm(found, user_id) {
    if (found.isExpired()) {
        await database_1.Invite.delete({ code: found.code });
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    }
    const channel = await database_1.Channel.findOne({
        where: { id: found.channel_id },
        relations: { recipients: true },
    });
    if (!channel || channel.type !== schemas_1.ChannelType.GROUP_DM)
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    let new_member = false;
    const existing = channel.recipients?.find((r) => r.user_id === user_id);
    if (!existing) {
        const { maxGroupDmRecipients } = util_2.Config.get().limits.channel;
        if ((channel.recipients?.length ?? 0) >= maxGroupDmRecipients)
            throw util_2.DiscordApiErrors.MAXIMUM_NUMBER_OF_RECIPIENTS_REACHED.withParams(String(maxGroupDmRecipients));
        const recipient = await database_1.Recipient.create({ channel_id: channel.id, user_id }).save();
        channel.recipients = [...(channel.recipients ?? []), recipient];
        new_member = true;
        found.uses++;
        await found.save();
        await (0, util_2.emitEvent)({
            event: "CHANNEL_CREATE",
            data: await util_2.DmChannelDTO.from(channel, [user_id]),
            user_id,
        });
        await (0, util_2.emitEvent)({
            event: "CHANNEL_RECIPIENT_ADD",
            data: { channel_id: channel.id, user: await database_1.User.getPublicUser(user_id) },
            channel_id: channel.id,
        });
        await database_1.Channel.sendSystemMessage(channel, found.inviter_id ?? user_id, schemas_1.MessageType.RECIPIENT_ADD, { mention_ids: [user_id] });
    }
    else if (existing.closed) {
        existing.closed = false;
        await existing.save();
        await (0, util_2.emitEvent)({
            event: "CHANNEL_CREATE",
            data: await util_2.DmChannelDTO.from(channel, [user_id]),
            user_id,
        });
    }
    const invite = await database_1.Invite.findOneOrFail({
        where: { code: found.code },
        relations: { inviter: true, channel: true },
    });
    await invite.loadGroupRecipients();
    return { ...invite.toPublicJSON(), new_member };
}
router.get("/:invite_code", (0, middlewares_1.route)({
    responses: {
        "200": {
            body: "Invite",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const invite_code = await database_1.Invite.resolveCode(req.params.invite_code);
    const invite = await database_1.Invite.findOne({
        where: { code: invite_code },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])), //TODO: clean up
    });
    if (invite?.isFriendInvite()) {
        if (invite.isExpired()) {
            await database_1.Invite.delete({ code: invite_code });
            throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
        }
        return res.json(invite.toPublicJSON());
    }
    if (!invite?.channel || (!invite.guild && invite.channel.type !== schemas_1.ChannelType.GROUP_DM))
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    if (invite.isExpired()) {
        await database_1.Invite.delete({ code: invite_code });
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    }
    await invite.loadGroupRecipients();
    await invite.guild?.withPresenceCount();
    const eventId = req.query.guild_scheduled_event_id ?? req.query.event;
    const guild_id = invite.guild?.id;
    const event = guild_id && typeof eventId === "string" && /^\d+$/.test(eventId)
        ? await database_1.GuildScheduledEvent.findOne({
            where: { id: eventId, guild_id },
            relations: { creator: true },
        })
        : null;
    const visible = !!event &&
        (!event.channel_id ||
            (req.isAuthenticated && (await database_1.Member.exists({ where: { id: req.user_id, guild_id } }))
                ? (await (0, util_2.getPermission)(req.user_id, guild_id, event.channel_id)).has("VIEW_CHANNEL")
                : await (async () => {
                    const [channel, everyoneRole] = await Promise.all([
                        database_1.Channel.findOne({ where: { id: event.channel_id, guild_id }, select: { id: true, permission_overwrites: true } }),
                        database_1.Role.findOne({ where: { id: guild_id }, select: { id: true, permissions: true } }),
                    ]);
                    if (!channel || !everyoneRole)
                        return false;
                    const overwrite = channel.permission_overwrites?.find((x) => x.type === schemas_1.ChannelPermissionOverwriteType.role && x.id === guild_id);
                    return new util_2.Permissions(util_2.Permissions.channelPermission(overwrite ? [overwrite] : [], BigInt(everyoneRole.permissions ?? "0"), guild_id)).has("VIEW_CHANNEL");
                })()));
    res.status(200).send({
        ...invite.toPublicJSON(),
        ...(event && visible ? { guild_scheduled_event: await database_1.ScheduledEvents.serialize(event) } : {}),
    });
});
router.post("/:invite_code", (0, middlewares_1.route)({
    right: "USE_MASS_INVITES",
    responses: {
        "200": {
            body: "Invite",
        },
        401: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    if (req.user_bot && !util_2.Config.get().user.botsCanUseInvites)
        throw util_2.DiscordApiErrors.BOT_PROHIBITED_ENDPOINT;
    const invite_code = await database_1.Invite.resolveCode(req.params.invite_code);
    const { public_flags } = req.user;
    const found = await database_1.Invite.findOne({
        where: { code: invite_code },
    });
    if (!found)
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    if (found.isFriendInvite()) {
        if (req.user_bot)
            throw util_2.DiscordApiErrors.BOT_PROHIBITED_ENDPOINT;
        const { new_friend } = await (0, util_1.acceptFriendInvite)(found, req.user_id);
        found.inviter = await database_1.User.findOneOrFail({ where: { id: found.inviter_id } });
        return res.json({ ...found.toPublicJSON(), new_member: new_friend });
    }
    if (!found.guild_id)
        return res.json(await joinGroupDm(found, req.user_id));
    const { guild_id } = found;
    const { features, incidents_data } = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
    });
    const ban = await database_1.Ban.findOne({
        where: [
            { guild_id: guild_id, user_id: req.user_id },
            { guild_id: guild_id, ip: req.ip },
        ],
    });
    if (ban) {
        console.log(`[Invite] User ${req.user_id} tried to join guild ${guild_id} but is banned by ${ban.user_id === req.user_id ? "User ID" : "IP address"}.`);
        throw util_2.DiscordApiErrors.USER_BANNED;
    }
    if ((BigInt(public_flags) & schemas_1.UserFlags.FLAGS.QUARANTINED) === schemas_1.UserFlags.FLAGS.QUARANTINED) {
        console.log(`[Invite] User ${req.user_id} tried to join guild ${guild_id} but is quarantined.`);
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    }
    if (features.includes("INTERNAL_EMPLOYEE_ONLY") && (public_flags & 1) !== 1) {
        console.log(`[Invite] User ${req.user_id} tried to join guild ${guild_id} but is not staff.`);
        throw new HTTPError_1.HTTPError("Only intended for the staff of this instance.", 401);
    }
    if (features.includes("INVITES_DISABLED")) {
        console.log(`[Invite] User ${req.user_id} tried to join guild ${guild_id} but joins are closed.`);
        throw new HTTPError_1.HTTPError("Sorry, this guild has joins closed.", 403);
    }
    const invitesPaused = incidents_data?.invites_disabled_until && new Date(incidents_data.invites_disabled_until).getTime() > Date.now();
    if (invitesPaused && !(await database_1.Member.findOne({ where: { id: req.user_id, guild_id }, select: { index: true } }))) {
        throw new HTTPError_1.HTTPError("Invites to this server are paused.", 403);
    }
    if ((0, util_1.isApplyGuild)(features) && !(found.flags & util_1.APPLICATION_BYPASS_INVITE_FLAG) && !(await database_1.Member.exists({ where: { id: req.user_id, guild_id } }))) {
        if (found.isExpired())
            throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
        const join_request = await (0, util_1.startJoinRequest)(guild_id, req.user_id);
        const invite = await database_1.Invite.findOneOrFail({
            where: { code: invite_code },
            relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])),
        });
        await invite.guild?.withPresenceCount();
        return res.json({
            ...invite.toPublicJSON(),
            new_member: true,
            show_verification_form: true,
            join_request: join_request.toJSON("self"),
        });
    }
    const { new_member } = await database_1.Invite.joinGuild(req.user_id, invite_code);
    if (new_member)
        await (0, util_1.onGuildMemberJoin)(guild_id, req.user_id, invite_code);
    const invite = await database_1.Invite.findOneOrFail({
        where: { code: invite_code },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])),
    }).catch(() => null);
    if (!invite)
        return res.json({ code: invite_code, guild_id, new_member });
    await invite.guild?.withPresenceCount();
    res.json({ ...invite.toPublicJSON(), new_member });
});
// * cant use permission of route() function because path doesn't have guild_id/channel_id
router.delete("/:invite_code", (0, middlewares_1.route)({
    responses: {
        "200": {
            body: "Invite",
        },
        401: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const invite_code = await database_1.Invite.resolveCode(req.params.invite_code);
    const invite = await database_1.Invite.findOne({
        where: { code: invite_code },
        relations: Object.fromEntries(database_1.PublicInviteRelation.map((i) => [i, true])),
    });
    if (!invite)
        throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
    const { guild_id, channel_id } = invite;
    if (invite.isFriendInvite()) {
        if (invite.inviter_id !== req.user_id)
            throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
        await database_1.Invite.delete({ code: invite_code });
        return res.json(invite.toMetadataJSON());
    }
    if (!guild_id) {
        if (!(await database_1.Recipient.exists({ where: { channel_id, user_id: req.user_id } })))
            throw util_2.DiscordApiErrors.UNKNOWN_INVITE;
        await database_1.Invite.delete({ code: invite_code });
        await invite.loadGroupRecipients();
        return res.json(invite.toMetadataJSON());
    }
    const permission = await (0, util_2.getPermission)(req.user_id, guild_id, channel_id);
    if (!permission.has("MANAGE_GUILD") && !permission.has("MANAGE_CHANNELS"))
        throw new HTTPError_1.HTTPError("You missing the MANAGE_GUILD or MANAGE_CHANNELS permission", 401);
    permission.assertMfa("MANAGE_GUILD");
    await Promise.all([
        database_1.Invite.delete({ code: invite_code }),
        database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.INVITE_DELETE,
            changes: database_1.AuditLog.diff({ ...invite, inviter_id: invite.inviter_id }, {}, ["code", "channel_id", "inviter_id", "uses", "max_uses", "max_age", "temporary", "flags"]),
            reason: req.headers["x-audit-log-reason"],
        }),
        (0, util_2.emitEvent)({
            event: "INVITE_DELETE",
            guild_id: guild_id,
            data: {
                channel_id: channel_id,
                guild_id: guild_id,
                code: invite_code,
            },
        }),
    ]);
    res.json(invite.toMetadataJSON());
});
exports.default = router;
//# sourceMappingURL=index.js.map