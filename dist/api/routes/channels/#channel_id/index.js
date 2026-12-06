"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true, recipients: true },
    });
    if (channel.isDm()) {
        const recipient = channel.recipients?.find((r) => r.user_id === req.user_id);
        return res.send({
            ...(await util_2.DmChannelDTO.from(channel, [req.user_id])),
            last_pin_timestamp: channel.last_pin_timestamp?.toISOString() ?? undefined,
            is_spam: false,
            is_message_request: !!recipient?.message_request_timestamp,
            is_message_request_timestamp: recipient?.message_request_timestamp?.toISOString() ?? null,
            ...(channel.type === schemas_1.ChannelType.GROUP_DM && { blocked_user_warning_dismissed: !!recipient?.blocked_user_warning_dismissed }),
        });
    }
    if (!channel.guild_id)
        return res.send(channel.toJSON());
    if (channel.isThread()) {
        const member = await database_1.ThreadMember.findOne({
            where: { id: channel.id, user_id: req.user_id },
        });
        return res.send({ ...channel.toJSON(), ...(member ? { member: member.toJSON() } : {}) });
    }
    channel.position = await database_1.Channel.calculatePosition(channel_id, channel.guild_id, channel.guild);
    return res.send(channel);
});
router.delete("/", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    if (channel.type === schemas_1.ChannelType.DM) {
        const recipient = await database_1.Recipient.findOneOrFail({
            where: { channel_id: channel_id, user_id: req.user_id },
        });
        recipient.closed = true;
        await Promise.all([
            recipient.save(),
            (0, util_2.emitEvent)({
                event: "CHANNEL_DELETE",
                data: channel.toJSON(),
                user_id: req.user_id,
            }),
        ]);
    }
    else if (channel.type === schemas_1.ChannelType.GROUP_DM) {
        await database_1.Channel.removeRecipientFromChannel(channel, req.user_id);
        return res.send(await util_2.DmChannelDTO.from(channel));
    }
    else if (channel.isThread()) {
        req.permission.hasThrow("MANAGE_THREADS");
        const data = {
            id: channel_id,
            guild_id: channel.guild_id,
            parent_id: channel.parent_id,
            type: channel.type,
        };
        const transaction_id = util_2.Snowflake.generate();
        await database_1.Channel.delete({ id: channel_id });
        await database_1.AuditLog.log({
            guild_id: channel.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.THREAD_DELETE,
            target_id: channel_id,
            changes: database_1.AuditLog.diff((0, util_1.threadAuditState)(channel), {}, database_1.AuditLog.threadKeys),
            reason: req.headers["x-audit-log-reason"],
        });
        await (0, util_2.emitEvent)({
            event: "THREAD_DELETE",
            data,
            channel_id,
            transaction_id,
        });
        if (!channel.isPrivateThread())
            await (0, util_2.emitEvent)({
                event: "THREAD_DELETE",
                data,
                channel_id: channel.parent_id,
                transaction_id,
            });
    }
    else {
        req.permission.hasThrow("MANAGE_CHANNELS");
        if (channel.type == schemas_1.ChannelType.GUILD_CATEGORY) {
            const channels = await database_1.Channel.find({
                where: { parent_id: channel_id },
            });
            for await (const c of channels) {
                c.parent_id = null;
                await Promise.all([
                    database_1.Channel.update({ id: c.id }, { parent_id: null }),
                    (0, util_2.emitEvent)({
                        event: "CHANNEL_UPDATE",
                        data: c.toJSON(),
                        guild_id: c.guild_id ?? undefined,
                        channel_id: c.id,
                    }),
                ]);
            }
        }
        if (channel.guild_id && [schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE].includes(channel.type))
            await database_1.VoiceChannels.evict(channel.guild_id, channel_id);
        await database_1.Channel.deleteChannel(channel);
        if (channel.guild_id)
            await database_1.AuditLog.log({
                guild_id: channel.guild_id,
                user_id: req.user_id,
                action_type: schemas_1.AuditLogEvents.CHANNEL_DELETE,
                target_id: channel_id,
                changes: database_1.AuditLog.diff(channel, {}, database_1.AuditLog.channelKeys),
                reason: req.headers["x-audit-log-reason"],
            });
        await (0, util_2.emitEvent)({
            event: "CHANNEL_DELETE",
            data: channel.toJSON(),
            guild_id: channel.guild_id ?? undefined,
            channel_id,
        });
    }
    res.send(channel);
    void (0, util_1.purgeDeletedChannels)();
});
const THREAD_FIELDS = ["archived", "locked", "auto_archive_duration", "invitable"];
router.patch("/", (0, middlewares_1.route)({
    requestBody: "ChannelModifySchema",
    permission: "VIEW_CHANNEL",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const payload = req.body;
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true },
    });
    if (payload.name != null)
        await (0, util_1.enforceNameAutomod)({
            user_id: req.user_id,
            name: payload.name,
            field: "name",
            source: channel.isThread() ? "thread_name" : "channel_name",
            guild_id: channel.guild_id,
            channel_id: channel.id,
        });
    const channelLimits = util_2.Config.get().limits.channel;
    const errors = {};
    const maxName = channel.isThread() ? 100 : channelLimits.maxName;
    if (payload.name != null && channel.guild_id && !channel.isThread())
        payload.name = database_1.Channel.normalizeName(channel.type, payload.name);
    if (payload.name !== undefined && (payload.name.length < 1 || payload.name.length > maxName))
        errors["name"] = (0, util_2.makeObjectErrorContent)("BASE_TYPE_BAD_LENGTH", `Must be between 1 and ${maxName} in length.`);
    if (channel.isThread() && payload.auto_archive_duration != null && !util_1.AUTO_ARCHIVE_DURATIONS.includes(Number(payload.auto_archive_duration)))
        errors["auto_archive_duration"] = (0, util_2.makeObjectErrorContent)(util_1.AUTO_ARCHIVE_DURATION_ERROR.code, util_1.AUTO_ARCHIVE_DURATION_ERROR.message);
    if (payload.topic && payload.topic.length > (channel.isForum() ? 4096 : channelLimits.maxTopic))
        errors["topic"] = (0, util_2.makeObjectErrorContent)("BASE_TYPE_BAD_LENGTH", `Must be ${channel.isForum() ? 4096 : channelLimits.maxTopic} or fewer in length.`);
    if (payload.user_limit !== undefined && payload.user_limit < 0)
        errors["user_limit"] = (0, util_2.makeObjectErrorContent)("BASE_TYPE_BAD_VALUE", "User limit must be 0 or higher");
    if (Object.keys(errors).length)
        throw new util_2.FieldError(50035, "Invalid Form Body", errors);
    if (channel.isThread()) {
        const auditBefore = (0, util_1.threadAuditState)(channel);
        const meta = channel.thread_metadata;
        const perms = req.permission;
        const isOwner = channel.owner_id === req.user_id;
        const manage = () => perms.hasWithMfa("MANAGE_THREADS");
        const unarchiveOnly = Object.keys(payload).every((k) => k === "archived" || k === "locked") && payload.archived === false;
        if (payload.permission_overwrites)
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        if (meta.archived && payload.archived !== false && !manage())
            throw util_2.DiscordApiErrors.CANNOT_EDIT_ARCHIVED_THREAD;
        if (meta.archived && meta.locked && payload.archived === false && !manage())
            throw util_2.DiscordApiErrors.THREAD_IS_LOCKED;
        if (!isOwner && !(unarchiveOnly && (await database_1.ThreadMember.existsBy({ id: channel.id, user_id: req.user_id }))) && !manage())
            throw util_2.DiscordApiErrors.MISSING_PERMISSIONS;
        const changesRate = payload.rate_limit_per_user !== undefined && (payload.rate_limit_per_user || 0) !== (channel.rate_limit_per_user || 0);
        const changesFlags = payload.flags !== undefined && payload.flags !== channel.flags;
        const changesInvitable = payload.invitable !== undefined && payload.invitable !== (meta.invitable ?? true);
        if ((changesRate || changesFlags || (changesInvitable && !isOwner)) && !manage())
            throw util_2.DiscordApiErrors.MISSING_PERMISSIONS;
        if (payload.locked !== undefined && payload.locked !== !!meta.locked && !manage())
            throw util_2.DiscordApiErrors.MISSING_PERMISSIONS;
        const changes = {};
        if (payload.applied_tags) {
            const parent = await database_1.Channel.findOneOrFail({
                where: { id: channel.parent_id },
                relations: { available_tags: true },
            });
            const realTags = new Map((parent.available_tags ?? []).map((tag) => [tag.id, tag]));
            const applied = [...new Set(payload.applied_tags)];
            if (applied.length > 5)
                throw new util_2.FieldError(50035, "Invalid Form Body", {
                    applied_tags: (0, util_2.makeObjectErrorContent)("BASE_TYPE_MAX_LENGTH", "Must be 5 or fewer in length."),
                });
            if (applied.find((tag) => !realTags.has(tag)))
                throw new util_2.FieldError(50035, "Invalid Form Body", {
                    applied_tags: (0, util_2.makeObjectErrorContent)("INVALID_TAG", "Invalid tag"),
                });
            const changed = new Set(channel.applied_tags || []).symmetricDifference(new Set(applied));
            if ([...changed].some((tag) => realTags.get(tag)?.moderated))
                perms.hasThrow("MANAGE_THREADS");
            changes.applied_tags = applied;
        }
        const renamed = payload.name !== undefined && payload.name !== channel.name;
        if (payload.name !== undefined)
            changes.name = payload.name.trim();
        if (payload.rate_limit_per_user !== undefined)
            changes.rate_limit_per_user = payload.rate_limit_per_user;
        if (payload.flags !== undefined) {
            const pinned = Number(util_2.ChannelFlags.FLAGS.PINNED);
            changes.flags = (channel.flags & ~pinned) | (payload.flags & pinned);
            if (changes.flags & pinned && !(channel.flags & pinned)) {
                const others = await database_1.Channel.find({
                    where: { parent_id: channel.parent_id, id: (0, typeorm_1.Not)(channel.id) },
                });
                for (const other of others.filter((o) => o.flags & pinned)) {
                    other.flags &= ~pinned;
                    await database_1.Channel.update({ id: other.id }, { flags: other.flags });
                    await (0, util_1.emitThreadUpdate)(other);
                }
            }
        }
        Object.assign(channel, changes);
        const newMeta = { ...meta };
        if (payload.locked !== undefined)
            newMeta.locked = payload.locked;
        if (payload.invitable !== undefined && channel.isPrivateThread())
            newMeta.invitable = payload.invitable;
        if (payload.auto_archive_duration !== undefined) {
            newMeta.auto_archive_duration = payload.auto_archive_duration;
            newMeta.archive_timestamp = new Date().toISOString();
        }
        channel.thread_metadata = newMeta;
        await database_1.Channel.update({ id: channel.id }, { ...changes, thread_metadata: newMeta });
        if (payload.archived !== undefined && payload.archived !== meta.archived)
            await (0, util_1.setThreadArchived)(channel, payload.archived);
        const threadChanges = database_1.AuditLog.diff(auditBefore, (0, util_1.threadAuditState)(channel), database_1.AuditLog.threadKeys);
        if (threadChanges.length && channel.guild_id)
            await database_1.AuditLog.log({
                guild_id: channel.guild_id,
                user_id: req.user_id,
                action_type: schemas_1.AuditLogEvents.THREAD_UPDATE,
                target_id: channel.id,
                changes: threadChanges,
                reason: req.headers["x-audit-log-reason"],
            });
        await (0, util_1.emitThreadUpdate)(channel);
        if (renamed)
            await (0, util_1.sendMessage)({
                channel_id: channel.id,
                type: schemas_1.MessageType.CHANNEL_NAME_CHANGE,
                content: channel.name,
                author_id: req.user_id,
            });
        return res.send(channel.toJSON());
    }
    req.permission.hasThrow("MANAGE_CHANNELS");
    if (payload.permission_overwrites)
        (0, util_1.assertOverwriteChanges)(req.permission, channel.permission_overwrites, payload.permission_overwrites, true);
    for (const key of THREAD_FIELDS)
        delete payload[key];
    delete payload.applied_tags;
    delete payload.application_id;
    if (payload.flags !== undefined)
        payload.flags = util_2.ChannelFlags.settable(channel.flags, payload.flags, util_2.ChannelFlags.USER_SETTABLE);
    if (payload.parent_id && payload.parent_id !== channel.parent_id) {
        if (!channel.guild_id || channel.type === schemas_1.ChannelType.GUILD_CATEGORY)
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        const parent = await database_1.Channel.findOne({ where: { id: payload.parent_id, guild_id: channel.guild_id }, select: { id: true, type: true } });
        if (parent?.type !== schemas_1.ChannelType.GUILD_CATEGORY)
            throw util_2.DiscordApiErrors.UNKNOWN_CHANNEL;
    }
    if (payload.owner !== undefined) {
        if (channel.type !== schemas_1.ChannelType.GROUP_DM)
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        if (channel.owner_id !== req.user_id)
            throw util_2.DiscordApiErrors.MISSING_PERMISSIONS;
        if (!(await database_1.Recipient.exists({ where: { channel_id, user_id: payload.owner } })))
            throw util_2.DiscordApiErrors.INVALID_RECIPIENT;
        channel.owner_id = payload.owner;
        await database_1.Channel.update({ id: channel_id }, { owner_id: payload.owner });
        delete payload.owner;
    }
    if (payload.available_tags) {
        if (!channel.isForum())
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        if (payload.available_tags.length > 20)
            throw new util_2.FieldError(50035, "Invalid Form Body", {
                available_tags: (0, util_2.makeObjectErrorContent)("BASE_TYPE_MAX_LENGTH", "Must be 20 or fewer in length."),
            });
        const existing = new Map((channel.available_tags ?? []).map((tag) => [tag.id, tag]));
        const keep = new Set();
        const tags = [];
        for (const [position, input] of payload.available_tags.entries()) {
            const tag = (input.id && existing.get(input.id)) || database_1.Tag.create({ channel_id: channel.id });
            tag.position = position;
            tag.name = input.name.slice(0, 20);
            tag.moderated = !!input.moderated;
            tag.emoji_id = input.emoji_id ?? undefined;
            tag.emoji_name = input.emoji_id ? undefined : (input.emoji_name ?? undefined);
            await tag.save();
            keep.add(tag.id);
            tags.push(tag);
        }
        await Promise.all([...existing.values()].filter((tag) => !keep.has(tag.id)).map((tag) => database_1.Tag.delete({ id: tag.id })));
        channel.available_tags = tags;
        delete payload.available_tags;
    }
    if (payload.icon)
        payload.icon = await (0, util_2.handleFile)(`/channel-icons/${channel_id}`, payload.icon);
    if (payload.type !== undefined && payload.type !== channel.type) {
        const convertible = [schemas_1.ChannelType.GUILD_TEXT, schemas_1.ChannelType.GUILD_NEWS];
        if (!convertible.includes(channel.type) || !convertible.includes(payload.type))
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        if (payload.type === schemas_1.ChannelType.GUILD_NEWS &&
            !(await database_1.Guild.findOneOrFail({
                where: { id: channel.guild_id },
                select: { id: true, features: true },
            })).features.includes("NEWS"))
            throw (0, util_2.FieldErrors)({
                type: {
                    code: "BASE_TYPE_CHOICES",
                    message: `Value must be one of {${schemas_1.ChannelType.GUILD_TEXT}}.`,
                },
            });
    }
    if (payload.default_reaction_emoji)
        payload.default_reaction_emoji = {
            emoji_id: payload.default_reaction_emoji.emoji_id ?? null,
            emoji_name: payload.default_reaction_emoji.emoji_id ? null : (payload.default_reaction_emoji.emoji_name ?? null),
        };
    if (![schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE].includes(channel.type)) {
        delete payload.bitrate;
        delete payload.user_limit;
        delete payload.rtc_region;
        delete payload.video_quality_mode;
    }
    if (payload.topic === "")
        payload.topic = null;
    const columns = new Set(database_1.Channel.getRepository().metadata.columns.map((c) => c.propertyName));
    const update = Object.fromEntries(Object.entries(payload).filter(([key, value]) => columns.has(key) && key !== "id" && value !== undefined));
    const before = { name: channel.name ?? null, icon: channel.icon ?? null };
    const auditBefore = Object.fromEntries(database_1.AuditLog.channelKeys.map((key) => [key, channel[key]]));
    Object.assign(channel, update);
    if (Object.keys(update).length)
        await database_1.Channel.update({ id: channel.id }, update);
    if (channel.guild_id)
        channel.position = await database_1.Channel.calculatePosition(channel.id, channel.guild_id);
    if (channel.type === schemas_1.ChannelType.GROUP_DM) {
        channel.recipients = await database_1.Recipient.find({ where: { channel_id } });
        await database_1.Channel.emitPrivateChannelUpdate(channel);
        if ((channel.name ?? null) !== before.name)
            await database_1.Channel.sendSystemMessage(channel, req.user_id, schemas_1.MessageType.CHANNEL_NAME_CHANGE, {
                content: channel.name ?? "",
            });
        if ((channel.icon ?? null) !== before.icon)
            await database_1.Channel.sendSystemMessage(channel, req.user_id, schemas_1.MessageType.CHANNEL_ICON_CHANGE);
        return res.send(await util_2.DmChannelDTO.from(channel, [req.user_id]));
    }
    const changes = database_1.AuditLog.diff(auditBefore, channel, database_1.AuditLog.channelKeys).filter((change) => change.key !== "permission_overwrites");
    if (changes.length && channel.guild_id)
        await database_1.AuditLog.log({
            guild_id: channel.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.CHANNEL_UPDATE,
            target_id: channel_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    await (0, util_2.emitEvent)({
        event: "CHANNEL_UPDATE",
        data: channel.toJSON(),
        guild_id: channel.guild_id ?? undefined,
        channel_id,
    });
    res.send(channel.toJSON());
});
exports.default = router;
//# sourceMappingURL=index.js.map