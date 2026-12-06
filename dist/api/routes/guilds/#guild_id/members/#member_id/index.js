"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const express_1 = require("express");
const memberRoleAuthorization_1 = require("@spacebar/api/util/utility/memberRoleAuthorization");
const remoteCollectibles_1 = require("@spacebar/api/util/utility/remoteCollectibles");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const addMemberWithAccessToken = async (req, res, guild_id, member_id) => {
    const body = (req.body ?? {});
    if (!req.user_bot)
        throw util_1.DiscordApiErrors.MISSING_REQUIRED_OAUTH2_SCOPE;
    if (typeof body.access_token !== "string" || !body.access_token)
        throw (0, util_1.FieldErrors)({
            access_token: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    const app = await database_1.Application.findOne({
        where: { bot: { id: req.user_id } },
        select: { id: true },
    });
    const token = app
        ? await database_1.OAuth2Token.findOne({
            where: {
                access_token_hash: (0, util_1.hashOAuth2Token)(body.access_token),
                application_id: app.id,
                expires_at: (0, typeorm_1.MoreThan)(new Date()),
            },
        })
        : null;
    if (!token || token.user_id !== member_id)
        throw util_1.DiscordApiErrors.INVALID_OAUTH_TOKEN;
    if (!token.scopes.includes("guilds.join"))
        throw util_1.DiscordApiErrors.MISSING_REQUIRED_OAUTH2_SCOPE;
    const permission = await (0, util_1.getPermission)(req.user_id, guild_id);
    permission.hasThrow("CREATE_INSTANT_INVITE");
    if (await database_1.Member.existsBy({ id: member_id, guild_id }))
        return res.sendStatus(204);
    const nick = typeof body.nick === "string" && body.nick ? body.nick : undefined;
    const roles = Array.isArray(body.roles) ? [...new Set(body.roles.filter((role) => typeof role === "string" && role !== guild_id))] : [];
    if (nick)
        permission.hasThrow("MANAGE_NICKNAMES");
    if (roles.length)
        permission.hasThrow("MANAGE_ROLES");
    if (body.mute === true)
        permission.hasThrow("MUTE_MEMBERS");
    if (body.deaf === true)
        permission.hasThrow("DEAFEN_MEMBERS");
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, owner_id: true },
    });
    if (roles.length) {
        const found = await database_1.Role.find({
            where: roles.map((id) => ({ id, guild_id })),
            select: { id: true, position: true, managed: true },
        });
        if (found.length !== roles.length || found.some((role) => role.managed))
            throw util_1.DiscordApiErrors.UNKNOWN_ROLE;
        if (guild.owner_id !== req.user_id) {
            const botMember = await database_1.Member.findOneOrFail({
                where: { id: req.user_id, guild_id },
                relations: { roles: true },
                select: { id: true, roles: { id: true, position: true } },
            });
            const highest = Math.max(0, ...botMember.roles.map((role) => role.position));
            if (found.some((role) => role.position >= highest))
                throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        }
    }
    await database_1.Member.addToGuild(member_id, guild_id, false, {
        join_source_type: 1,
        inviter_id: req.user_id,
    });
    await (0, util_2.onGuildMemberJoin)(guild_id, member_id);
    if (body.mute === true || body.deaf === true)
        await database_1.Member.update({ id: member_id, guild_id }, { mute: body.mute === true, deaf: body.deaf === true });
    for (const role of roles)
        await database_1.Member.addRole(member_id, guild_id, role);
    if (nick)
        await database_1.Member.changeNickname(member_id, guild_id, nick);
    const member = await database_1.Member.findOneOrFail({
        where: { id: member_id, guild_id },
        relations: { roles: true, user: true },
        select: {
            index: true,
            ...Object.fromEntries(schemas_1.PublicMemberProjection.map((x) => [x, true])),
            user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
            roles: { id: true },
        },
    });
    return res.status(201).json({
        ...member.toPublicMember(),
        user: member.user.toPublicUser(),
        roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
    });
};
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "PublicMember",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, member_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const member = await database_1.Member.findOneOrFail({
        where: { id: member_id, guild_id },
        relations: { roles: true, user: true },
        select: {
            index: true,
            // only grab public member props
            ...Object.fromEntries(schemas_1.PublicMemberProjection.map((x) => [x, true])),
            // and public user props
            user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
            roles: {
                id: true,
            },
        },
    });
    return res.json({
        ...member.toPublicMember(),
        user: member.user.toPublicUser(),
        roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "MemberChangeSchema",
    responses: {
        200: {
            body: "Member",
        },
        400: {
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
    const { guild_id } = req.params;
    const member_id = req.params.member_id === "@me" ? req.user_id : req.params.member_id;
    const body = req.body;
    const member = await database_1.Member.findOneOrFail({
        where: { id: member_id, guild_id },
        relations: { roles: true, user: true },
    });
    const before = {
        nick: member.nick,
        mute: member.mute,
        deaf: member.deaf,
        communication_disabled_until: member.communication_disabled_until?.toISOString() ?? null,
    };
    const rolesBefore = member.roles.map((role) => role.id);
    const permission = await (0, util_1.getPermission)(req.user_id, guild_id);
    let authorizedRoles;
    if ("roles" in body) {
        permission.hasThrow("MANAGE_ROLES");
        authorizedRoles = await (0, memberRoleAuthorization_1.authorizeMemberRoleChanges)(req.user_id, guild_id, rolesBefore, body.roles ?? []);
    }
    if ("nick" in body) {
        (0, IdentityModeration_1.assertIdentityNameAllowed)(body.nick, "nick", { user_id: req.user_id, guild_id });
        if (member_id != req.user_id) {
            permission.hasThrow("MANAGE_NICKNAMES");
            await (0, util_2.assertOutranks)(guild_id, req.user_id, member_id);
        }
        else {
            permission.hasThrow("CHANGE_NICKNAME");
        }
        if (!body.nick) {
            delete body.nick;
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            //@ts-expect-error shut up
            member.nick = null; // remove the nickname
        }
    }
    const profileFields = [
        "bio",
        "avatar",
        "avatar_description",
        "avatar_id",
        "avatar_decoration_sku_id",
        "collectibles",
        "display_name_font_id",
        "display_name_effect_id",
        "display_name_colors",
        "vad_colors",
    ];
    if (member_id != req.user_id && profileFields.some((field) => field in body)) {
        const rights = await (0, util_1.getRights)(req.user_id);
        rights.hasThrow("MANAGE_USERS");
        await (0, util_2.noteRightsBypass)(req, "MANAGE_USERS", member_id);
    }
    const { avatar_decoration_sku_id, collectibles, display_name_font_id, display_name_effect_id, display_name_colors, avatar_description, avatar_id, vad_colors, channel_id: voiceChannelId, ...changes } = body;
    if ("mute" in body)
        permission.hasThrow("MUTE_MEMBERS");
    if ("deaf" in body)
        permission.hasThrow("DEAFEN_MEMBERS");
    if ("channel_id" in body) {
        permission.hasThrow("MOVE_MEMBERS");
        if (voiceChannelId) {
            if (!(await database_1.Channel.exists({ where: { id: voiceChannelId, guild_id } })))
                throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
            const target = await (0, util_1.getPermission)(req.user_id, guild_id, voiceChannelId);
            target.hasThrow("CONNECT");
            target.hasThrow("MOVE_MEMBERS");
            if (!(await (0, util_1.getPermission)(member_id, guild_id, voiceChannelId)).has("CONNECT"))
                throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("CONNECT");
        }
    }
    if ("mute" in body || "deaf" in body || "channel_id" in body) {
        const voiceState = await database_1.VoiceState.findOne({
            where: { user_id: member_id, guild_id, channel_id: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
            select: { id: true, channel_id: true },
        });
        if (!voiceState)
            throw util_1.DiscordApiErrors.TARGET_USER_IS_NOT_CONNECTED_TO_VOICE;
        const current = await (0, util_1.getPermission)(req.user_id, guild_id, voiceState.channel_id);
        if ("mute" in body)
            current.hasThrow("MUTE_MEMBERS");
        if ("deaf" in body)
            current.hasThrow("DEAFEN_MEMBERS");
        if ("channel_id" in body)
            current.hasThrow("MOVE_MEMBERS");
    }
    if (changes.avatar)
        changes.avatar = await (0, util_1.handleFile)(`/guilds/${guild_id}/users/${member_id}/avatars`, changes.avatar);
    else if (changes.avatar === null)
        Object.assign(member, { avatar: null });
    if (avatar_decoration_sku_id !== undefined) {
        const home = member_id === req.user_id ? member.user?.federated_instance : null;
        const decoration = avatar_decoration_sku_id
            ? ((await util_1.Collectibles.item(avatar_decoration_sku_id, util_1.CollectibleItemType.AVATAR_DECORATION)) ??
                (home ? await (0, remoteCollectibles_1.remoteDecorationFor)(home, avatar_decoration_sku_id) : undefined))
            : undefined;
        if (avatar_decoration_sku_id && !decoration?.asset)
            throw (0, util_1.FieldErrors)({ avatar_decoration_sku_id: { code: "50057", message: "Invalid SKU" } });
        Object.assign(member, {
            avatar_decoration_data: decoration?.asset ? { asset: decoration.asset, sku_id: decoration.sku_id, expires_at: null } : null,
        });
    }
    if (collectibles !== undefined) {
        const nameplate = collectibles?.nameplate ? await util_1.Collectibles.item(collectibles.nameplate.sku_id, util_1.CollectibleItemType.NAMEPLATE) : undefined;
        if (collectibles?.nameplate && !nameplate?.asset)
            throw (0, util_1.FieldErrors)({ collectibles: { code: "50057", message: "Invalid SKU" } });
        Object.assign(member, {
            collectibles: nameplate?.asset
                ? {
                    nameplate: {
                        asset: nameplate.asset,
                        sku_id: nameplate.sku_id,
                        label: nameplate.label ?? "",
                        palette: nameplate.palette ?? "",
                        expires_at: null,
                    },
                }
                : null,
        });
    }
    if (display_name_font_id !== undefined || display_name_effect_id !== undefined || display_name_colors !== undefined)
        Object.assign(member, {
            display_name_styles: display_name_font_id == null && display_name_effect_id == null && !display_name_colors?.length
                ? null
                : {
                    font_id: display_name_font_id ?? 0,
                    effect_id: display_name_effect_id ?? 0,
                    colors: display_name_colors ?? [],
                },
        });
    member.assign(changes);
    if (authorizedRoles)
        member.roles = authorizedRoles;
    if ("communication_disabled_until" in body) {
        permission.hasThrow("MODERATE_MEMBERS");
        const until = body.communication_disabled_until == null ? null : new Date(body.communication_disabled_until);
        if (until && (Number.isNaN(until.getTime()) || until.getTime() > Date.now() + 28 * 24 * 60 * 60 * 1000 + 60_000))
            throw (0, util_1.FieldErrors)({
                communication_disabled_until: {
                    code: "BASE_TYPE_BAD_DATETIME",
                    message: "Timeouts can last at most 28 days.",
                },
            });
        if (until && until.getTime() > Date.now()) {
            const guild = await database_1.Guild.findOneOrFail({
                where: { id: guild_id },
                select: { id: true, owner_id: true },
            });
            const targetPermission = util_1.Permissions.rolePermission(member.roles);
            if (guild.owner_id === member_id || (targetPermission & util_1.Permissions.FLAGS.ADMINISTRATOR) === util_1.Permissions.FLAGS.ADMINISTRATOR)
                throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MODERATE_MEMBERS");
            if (guild.owner_id !== req.user_id) {
                const actor = await database_1.Member.findOneOrFail({
                    where: { id: req.user_id, guild_id },
                    relations: { roles: true },
                });
                const highest = (roles) => Math.max(0, ...roles.filter((role) => role.id !== guild_id).map((role) => role.position));
                if (highest(actor.roles) <= highest(member.roles))
                    throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MODERATE_MEMBERS");
            }
        }
        member.communication_disabled_until = until && until.getTime() > Date.now() ? until : null;
    }
    await member.save();
    if ("mute" in body || "deaf" in body)
        await database_1.VoiceChannels.setServerMute(guild_id, member_id, { mute: body.mute, deaf: body.deaf });
    if ("channel_id" in body)
        await database_1.VoiceChannels.move(guild_id, member_id, voiceChannelId ?? null);
    else if (member.communication_disabled_until)
        await database_1.VoiceChannels.move(guild_id, member_id, null).catch(() => undefined);
    member.roles = member.roles.filter((x) => x.id !== guild_id);
    const data = {
        ...member.toPublicMember(),
        guild_id,
        user: member.user.toPublicUser(),
        roles: member.roles.map((x) => x.id),
    };
    // do not use promise.all as we have to first write to db before emitting the event to catch errors
    await (0, util_1.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data,
    });
    const reason = req.headers["x-audit-log-reason"];
    const after = {
        nick: member.nick,
        mute: member.mute,
        deaf: member.deaf,
        communication_disabled_until: member.communication_disabled_until?.toISOString() ?? null,
    };
    const auditChanges = database_1.AuditLog.diff(before, after, ["nick", "mute", "deaf", "communication_disabled_until"]);
    if (auditChanges.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.MEMBER_UPDATE,
            target_id: member_id,
            changes: auditChanges,
            reason,
        });
    const added = data.roles.filter((id) => !rolesBefore.includes(id));
    const removed = rolesBefore.filter((id) => id !== guild_id && !data.roles.includes(id));
    if ("roles" in body && (added.length || removed.length)) {
        const names = new Map((await database_1.Role.find({ where: { guild_id }, select: { id: true, name: true } })).map((role) => [role.id, role.name]));
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.MEMBER_ROLE_UPDATE,
            target_id: member_id,
            changes: [
                ...(added.length ? [{ key: "$add", new_value: added.map((id) => ({ id, name: names.get(id) })) }] : []),
                ...(removed.length ? [{ key: "$remove", new_value: removed.map((id) => ({ id, name: names.get(id) })) }] : []),
            ],
            reason,
        });
    }
    if ("nick" in body)
        await (0, util_2.checkMemberProfile)(guild_id, member_id, "username_update").catch((e) => console.error("[AutoMod] profile check failed", e));
    res.json(data);
});
router.put("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "MemberJoinGuildResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const rights = await (0, util_1.getRights)(req.user_id);
    const { guild_id } = req.params;
    let { member_id } = req.params;
    if (member_id === "@me") {
        member_id = req.user_id;
        rights.hasThrow("JOIN_GUILDS");
        if (req.user_bot && !util_1.Config.get().user.botsCanUseInvites)
            throw util_1.DiscordApiErrors.BOT_PROHIBITED_ENDPOINT;
    }
    else {
        return addMemberWithAccessToken(req, res, guild_id, member_id);
    }
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
    });
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    const alreadyMember = await database_1.Member.existsBy({ id: member_id, guild_id });
    if (!alreadyMember && !guild.features.includes("DISCOVERABLE")) {
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    }
    const emoji = await database_1.Emoji.find({
        where: { guild_id: guild_id },
    });
    const roles = await database_1.Role.find({
        where: { guild_id: guild_id },
    });
    const stickers = await database_1.Sticker.find({
        where: { guild_id: guild_id },
    });
    if (!alreadyMember && req.query.lurker === "true") {
        if (await database_1.Ban.exists({ where: { guild_id, user_id: member_id } }))
            throw util_1.DiscordApiErrors.USER_BANNED;
        const full = await database_1.Guild.findOneOrFail({
            where: { id: guild_id },
            relations: Object.fromEntries(database_1.PublicGuildRelations.map((i) => [i, true])),
            relationLoadStrategy: "query",
        });
        const sessionId = typeof req.query.session_id === "string" ? req.query.session_id : undefined;
        await (0, util_1.emitEvent)({
            event: "GUILD_CREATE",
            data: {
                ...new util_1.ReadyGuildDTO(full).toJSON(),
                members: [],
                member_count: full.member_count,
                guild_hashes: {},
                guild_scheduled_events: [],
                joined_at: null,
                presences: [],
                stage_instances: [],
                threads: [],
                embedded_activities: [],
                voice_states: full.voice_states.map((x) => x.toPublicVoiceState()),
            },
            ...(sessionId ? { session_id: sessionId, session_user_id: member_id } : { user_id: member_id }),
        });
        return res.send({
            ...guild,
            emojis: emoji,
            roles: roles,
            stickers: stickers,
            approximate_presence_count: await database_1.Guild.countOnlineMembers(guild_id),
        });
    }
    if (!alreadyMember) {
        await database_1.Member.addToGuild(member_id, guild_id);
        await (0, util_2.onGuildMemberJoin)(guild_id, member_id);
    }
    res.send({ ...guild, emojis: emoji, roles: roles, stickers: stickers });
});
router.delete("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, member_id } = req.params;
    const permission = await (0, util_1.getPermission)(req.user_id, guild_id);
    const rights = await (0, util_1.getRights)(req.user_id);
    if (member_id === "@me" || member_id === req.user_id) {
        // TODO: unless force-joined
        rights.hasThrow("SELF_LEAVE_GROUPS");
    }
    else {
        rights.hasThrow("KICK_BAN_MEMBERS");
        permission.hasThrow("KICK_MEMBERS");
        await (0, util_2.assertOutranks)(guild_id, req.user_id, member_id);
    }
    const target = member_id === "@me" ? req.user_id : member_id;
    await database_1.Member.removeFromGuild(target, guild_id);
    if (target !== req.user_id)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.MEMBER_KICK,
            target_id: target,
            reason: req.headers["x-audit-log-reason"],
        });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map