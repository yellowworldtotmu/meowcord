"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_ACTIVE_EVENTS = 100;
const MAX_EXCEPTIONS = 100;
const MAX_RECURRENCE_RULE_LENGTH = 2048;
const AUDITED_FIELDS = [
    "name",
    "description",
    "channel_id",
    "privacy_level",
    "status",
    "entity_type",
    "location",
    "image",
    "recurrence_rule",
    "scheduled_start_time",
    "scheduled_end_time",
];
const fail = (field, message, code = "BASE_TYPE_INVALID") => {
    throw (0, util_1.FieldErrors)({ [field]: { code, message } });
};
const parseTime = (field, value) => {
    const date = typeof value === "string" ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime()))
        fail(field, "Invalid ISO8601 timestamp.", "DATE_TIME_TYPE_PARSE");
    return date;
};
const auditView = (event) => ({
    ...event,
    location: event.entity_metadata?.location ?? null,
    scheduled_start_time: event.scheduled_start_time ? new Date(event.scheduled_start_time).toISOString() : null,
    scheduled_end_time: event.scheduled_end_time ? new Date(event.scheduled_end_time).toISOString() : null,
});
const findEvent = async (guildId, eventId) => {
    const event = await database_1.GuildScheduledEvent.findOne({
        where: { id: eventId, guild_id: guildId },
        relations: { creator: true },
    });
    if (!event)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT;
    return event;
};
const canSee = async (userId, event) => {
    if (!event.channel_id)
        return true;
    const permission = await (0, util_1.getPermission)(userId, event.guild_id, event.channel_id).catch(() => null);
    return !!permission?.has("VIEW_CHANNEL");
};
const findVisibleEvent = async (req) => {
    const { guild_id, event_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const event = await findEvent(guild_id, event_id);
    if (!(await canSee(req.user_id, event)))
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT;
    return event;
};
const assertCanManage = async (userId, guildId, event) => {
    const permission = await (0, util_1.getPermission)(userId, guildId);
    if (permission.has("MANAGE_EVENTS"))
        return;
    if (permission.has("CREATE_EVENTS") && (!event || event.creator_id === userId))
        return;
    throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams(event ? "MANAGE_EVENTS" : "CREATE_EVENTS");
};
const applyBody = async (userId, guildId, body, event, creating) => {
    if (body.name !== undefined) {
        if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 100)
            fail("name", "Must be between 1 and 100 in length.", "BASE_TYPE_BAD_LENGTH");
        event.name = body.name.trim();
    }
    if (body.description !== undefined) {
        if (body.description !== null && (typeof body.description !== "string" || body.description.length > 1000))
            fail("description", "Must be 1000 or fewer in length.", "BASE_TYPE_MAX_LENGTH");
        event.description = body.description?.trim() || null;
    }
    if (body.privacy_level !== undefined) {
        if (body.privacy_level !== 2)
            fail("privacy_level", "Value must be one of {2}.", "BASE_TYPE_CHOICES");
        event.privacy_level = 2;
    }
    if (body.entity_type !== undefined) {
        if (![database_1.GuildScheduledEventEntityType.STAGE_INSTANCE, database_1.GuildScheduledEventEntityType.VOICE, database_1.GuildScheduledEventEntityType.EXTERNAL].includes(body.entity_type))
            fail("entity_type", "Value must be one of {1, 2, 3}.", "BASE_TYPE_CHOICES");
        event.entity_type = body.entity_type;
    }
    if (body.scheduled_start_time !== undefined) {
        const start = parseTime("scheduled_start_time", body.scheduled_start_time);
        if ((creating || start.getTime() !== new Date(event.scheduled_start_time).getTime()) &&
            start.getTime() < Date.now() - 60_000 &&
            event.status === database_1.GuildScheduledEventStatus.SCHEDULED)
            fail("scheduled_start_time", "Cannot schedule event in the past.", "GUILD_SCHEDULED_EVENT_SCHEDULE_PAST");
        event.scheduled_start_time = start;
    }
    if (body.scheduled_end_time !== undefined)
        event.scheduled_end_time = body.scheduled_end_time === null ? null : parseTime("scheduled_end_time", body.scheduled_end_time);
    if (body.entity_metadata !== undefined) {
        const location = body.entity_metadata?.location;
        if (location != null && (typeof location !== "string" || location.length > 100))
            fail("entity_metadata.location", "Must be between 1 and 100 in length.", "BASE_TYPE_BAD_LENGTH");
        event.entity_metadata = location ? { location: location.trim() } : null;
    }
    if (body.channel_id !== undefined)
        event.channel_id = body.channel_id || null;
    if (body.recurrence_rule != null && JSON.stringify(body.recurrence_rule).length > MAX_RECURRENCE_RULE_LENGTH)
        fail("recurrence_rule", `Must be ${MAX_RECURRENCE_RULE_LENGTH} or fewer characters once serialized.`, "BASE_TYPE_MAX_LENGTH");
    if (body.recurrence_rule !== undefined)
        event.recurrence_rule = body.recurrence_rule && typeof body.recurrence_rule === "object" ? body.recurrence_rule : null;
    if (body.auto_start !== undefined)
        event.auto_start = !!body.auto_start;
    if (!event.name)
        fail("name", "This field is required", "BASE_TYPE_REQUIRED");
    if (!event.entity_type)
        fail("entity_type", "This field is required", "BASE_TYPE_REQUIRED");
    if (!event.scheduled_start_time)
        fail("scheduled_start_time", "This field is required", "BASE_TYPE_REQUIRED");
    if (event.scheduled_end_time && new Date(event.scheduled_end_time).getTime() <= new Date(event.scheduled_start_time).getTime())
        fail("scheduled_end_time", "End time must be after the start time.", "GUILD_SCHEDULED_EVENT_END_BEFORE_START");
    if (event.entity_type === database_1.GuildScheduledEventEntityType.EXTERNAL) {
        event.channel_id = null;
        if (!event.entity_metadata?.location)
            fail("entity_metadata.location", "This field is required", "BASE_TYPE_REQUIRED");
        if (!event.scheduled_end_time)
            fail("scheduled_end_time", "This field is required", "BASE_TYPE_REQUIRED");
        return;
    }
    event.entity_metadata = null;
    if (!event.channel_id)
        fail("channel_id", "This field is required", "BASE_TYPE_REQUIRED");
    const channel = await database_1.Channel.findOne({
        where: { id: event.channel_id, guild_id: guildId },
        select: { id: true, type: true },
    });
    const expected = event.entity_type === database_1.GuildScheduledEventEntityType.STAGE_INSTANCE ? schemas_1.ChannelType.GUILD_STAGE_VOICE : schemas_1.ChannelType.GUILD_VOICE;
    if (!channel || channel.type !== expected)
        fail("channel_id", "Invalid channel for this event type.", "CHANNEL_TYPE_INVALID");
    const permission = await (0, util_1.getPermission)(userId, guildId, channel.id);
    if (!permission.has("VIEW_CHANNEL"))
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
};
const publishUser = (row, type) => (0, util_1.emitEvent)({
    event: type,
    guild_id: row.guild_id,
    data: { ...row.toJSON(), guild_id: row.guild_id },
});
const rsvp = async (event, userId, exceptionId, response) => {
    const existing = await database_1.GuildScheduledEventUser.findOne({
        where: {
            guild_scheduled_event_id: event.id,
            user_id: userId,
            guild_scheduled_event_exception_id: exceptionId ?? (0, typeorm_1.IsNull)(),
        },
    });
    const row = existing ??
        database_1.GuildScheduledEventUser.create({
            guild_scheduled_event_id: event.id,
            user_id: userId,
            guild_id: event.guild_id,
            guild_scheduled_event_exception_id: exceptionId,
        });
    row.response = response;
    await row.save();
    await publishUser(row, "GUILD_SCHEDULED_EVENT_USER_ADD");
    return row;
};
const listUsers = async (req, res) => {
    const event = await findVisibleEvent(req);
    const exceptionId = req.params.exception_id ?? null;
    const limit = Math.min(Math.max(Number(req.query.limit ?? 100) || 100, 1), 100);
    const { before, after } = req.query;
    const rows = await database_1.GuildScheduledEventUser.find({
        where: {
            guild_scheduled_event_id: event.id,
            guild_scheduled_event_exception_id: exceptionId ?? (0, typeorm_1.IsNull)(),
            response: 1,
            ...(before ? { user_id: (0, typeorm_1.LessThan)(before) } : after ? { user_id: (0, typeorm_1.MoreThan)(after) } : {}),
        },
        relations: { user: true },
        order: { user_id: before ? "DESC" : "ASC" },
        take: limit,
    });
    const withMember = String(req.query.with_member) === "true";
    const members = withMember && rows.length
        ? await database_1.Member.find({
            where: { guild_id: event.guild_id, id: (0, typeorm_1.In)(rows.map((r) => r.user_id)) },
            relations: { roles: true },
        })
        : [];
    const memberMap = new Map(members.map((m) => [m.id, m]));
    res.json(rows.map((row) => {
        const member = memberMap.get(row.user_id);
        return {
            ...row.toJSON(),
            user: row.user?.toPublicUser(),
            ...(member ? { member: member.toPublicMember() } : {}),
        };
    }));
};
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const events = await database_1.ScheduledEvents.forGuilds([guild_id]);
    const visible = [];
    for (const event of events)
        if (await canSee(req.user_id, event))
            visible.push(event);
    const withCount = String(req.query.with_user_count) === "true";
    const counts = withCount ? await database_1.ScheduledEvents.userCounts(visible.map((e) => e.id)) : new Map();
    res.json(visible.map((event) => event.toJSON(withCount ? (counts.get(event.id) ?? 0) : undefined)));
});
router.post("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    await assertCanManage(req.user_id, guild_id);
    const body = (req.body ?? {});
    if (body.name === undefined)
        fail("name", "This field is required", "BASE_TYPE_REQUIRED");
    if (body.scheduled_start_time === undefined)
        fail("scheduled_start_time", "This field is required", "BASE_TYPE_REQUIRED");
    if (body.entity_type === undefined)
        fail("entity_type", "This field is required", "BASE_TYPE_REQUIRED");
    const open = await database_1.GuildScheduledEvent.count({
        where: {
            guild_id,
            status: (0, typeorm_1.In)([database_1.GuildScheduledEventStatus.SCHEDULED, database_1.GuildScheduledEventStatus.ACTIVE]),
        },
    });
    if (open >= MAX_ACTIVE_EVENTS)
        throw (0, util_1.FieldErrors)({
            guild_id: {
                code: "MAX_GUILD_SCHEDULED_EVENTS",
                message: "Maximum number of scheduled events reached (100).",
            },
        });
    const event = database_1.GuildScheduledEvent.create({
        id: util_1.Snowflake.generate(),
        guild_id,
        creator_id: req.user_id,
        status: database_1.GuildScheduledEventStatus.SCHEDULED,
        privacy_level: 2,
        exceptions: [],
        auto_start: false,
        description: null,
        image: null,
        entity_id: null,
        entity_metadata: null,
        recurrence_rule: null,
        scheduled_end_time: null,
        channel_id: null,
    });
    await applyBody(req.user_id, guild_id, body, event, true);
    if (body.image)
        event.image = (await (0, util_1.handleFile)(`/guild-events/${event.id}`, body.image)) ?? null;
    await event.save();
    const saved = await findEvent(guild_id, event.id);
    await database_1.ScheduledEvents.publish(saved, "GUILD_SCHEDULED_EVENT_CREATE");
    await rsvp(saved, req.user_id, null, 1);
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_CREATE,
        target_id: saved.id,
        changes: database_1.AuditLog.diff({}, auditView(saved), AUDITED_FIELDS),
        reason: req.headers["x-audit-log-reason"],
    });
    res.json(await database_1.ScheduledEvents.serialize(saved));
});
router.get("/:event_id/users/counts", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    if (!/^\d+$/.test(req.params.event_id))
        return res.json({
            guild_scheduled_event_count: 0,
            guild_scheduled_event_exception_counts: {},
        });
    const event = await findVisibleEvent(req);
    const raw = req.query.guild_scheduled_event_exception_ids;
    const exceptionIds = (Array.isArray(raw) ? raw : raw ? String(raw).split(",") : []).map(String).filter(Boolean).slice(0, 10);
    const total = (await database_1.ScheduledEvents.userCounts([event.id])).get(event.id) ?? 0;
    const exceptionCounts = {};
    if (exceptionIds.length) {
        const series = await database_1.GuildScheduledEventUser.find({
            where: {
                guild_scheduled_event_id: event.id,
                guild_scheduled_event_exception_id: (0, typeorm_1.IsNull)(),
                response: 1,
            },
            select: { user_id: true },
        });
        const overrides = await database_1.GuildScheduledEventUser.find({
            where: {
                guild_scheduled_event_id: event.id,
                guild_scheduled_event_exception_id: (0, typeorm_1.In)(exceptionIds),
            },
            select: { user_id: true, guild_scheduled_event_exception_id: true, response: true },
        });
        for (const id of exceptionIds) {
            const interested = new Set(series.map((row) => row.user_id));
            for (const row of overrides.filter((o) => o.guild_scheduled_event_exception_id === id)) {
                if (row.response === 1)
                    interested.add(row.user_id);
                else
                    interested.delete(row.user_id);
            }
            exceptionCounts[id] = interested.size;
        }
    }
    res.json({
        guild_scheduled_event_count: total,
        guild_scheduled_event_exception_counts: exceptionCounts,
    });
});
router.get("/:event_id/users", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), listUsers);
router.get("/:event_id/:exception_id/users", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), listUsers);
const putMe = async (req, res) => {
    const event = await findVisibleEvent(req);
    if ([database_1.GuildScheduledEventStatus.COMPLETED, database_1.GuildScheduledEventStatus.CANCELED].includes(event.status))
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT;
    const exceptionId = req.params.exception_id ?? null;
    const response = Number(req.body?.response ?? 1) === 0 ? 0 : 1;
    const row = await rsvp(event, req.user_id, exceptionId, response);
    res.json(row.toJSON());
};
const deleteMe = async (req, res) => {
    const event = await findVisibleEvent(req);
    const exceptionId = req.params.exception_id ?? null;
    const row = await database_1.GuildScheduledEventUser.findOne({
        where: {
            guild_scheduled_event_id: event.id,
            user_id: req.user_id,
            guild_scheduled_event_exception_id: exceptionId ?? (0, typeorm_1.IsNull)(),
        },
    });
    if (row) {
        await database_1.GuildScheduledEventUser.delete({ id: row.id });
        await publishUser(row, "GUILD_SCHEDULED_EVENT_USER_REMOVE");
    }
    res.sendStatus(204);
};
router.put("/:event_id/users/@me", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), putMe);
router.delete("/:event_id/users/@me", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), deleteMe);
router.put("/:event_id/:exception_id/users/@me", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), putMe);
router.delete("/:event_id/:exception_id/users/@me", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), deleteMe);
router.post("/:event_id/exceptions", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const event = await findVisibleEvent(req);
    await assertCanManage(req.user_id, event.guild_id, event);
    if (!event.recurrence_rule)
        fail("recurrence_rule", "Event is not recurring.", "GUILD_SCHEDULED_EVENT_NOT_RECURRING");
    const { original_scheduled_start_time, scheduled_start_time, scheduled_end_time, is_canceled } = req.body ?? {};
    const original = parseTime("original_scheduled_start_time", original_scheduled_start_time).toISOString();
    const existing = event.exceptions.find((e) => e.original_scheduled_start_time === original);
    if (!existing && event.exceptions.length >= MAX_EXCEPTIONS)
        fail("original_scheduled_start_time", `An event can have at most ${MAX_EXCEPTIONS} exceptions.`, "BASE_TYPE_MAX_LENGTH");
    const exception = {
        event_exception_id: existing?.event_exception_id ?? util_1.Snowflake.generate(),
        event_id: event.id,
        guild_id: event.guild_id,
        original_scheduled_start_time: original,
        scheduled_start_time: scheduled_start_time ? parseTime("scheduled_start_time", scheduled_start_time).toISOString() : null,
        scheduled_end_time: scheduled_end_time ? parseTime("scheduled_end_time", scheduled_end_time).toISOString() : null,
        is_canceled: !!is_canceled,
    };
    event.exceptions = [...event.exceptions.filter((e) => e.event_exception_id !== exception.event_exception_id), exception];
    await event.save();
    await (0, util_1.emitEvent)({
        event: existing ? "GUILD_SCHEDULED_EVENT_EXCEPTION_UPDATE" : "GUILD_SCHEDULED_EVENT_EXCEPTION_CREATE",
        guild_id: event.guild_id,
        data: exception,
    });
    res.json(exception);
});
router.patch("/:event_id/exceptions/:exception_id", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const event = await findVisibleEvent(req);
    await assertCanManage(req.user_id, event.guild_id, event);
    const exception = event.exceptions.find((e) => e.event_exception_id === req.params.exception_id);
    if (!exception)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT;
    const { scheduled_start_time, scheduled_end_time, is_canceled } = req.body ?? {};
    if (scheduled_start_time !== undefined)
        exception.scheduled_start_time = scheduled_start_time ? parseTime("scheduled_start_time", scheduled_start_time).toISOString() : null;
    if (scheduled_end_time !== undefined)
        exception.scheduled_end_time = scheduled_end_time ? parseTime("scheduled_end_time", scheduled_end_time).toISOString() : null;
    if (is_canceled !== undefined)
        exception.is_canceled = !!is_canceled;
    event.exceptions = [...event.exceptions];
    await event.save();
    await (0, util_1.emitEvent)({
        event: "GUILD_SCHEDULED_EVENT_EXCEPTION_UPDATE",
        guild_id: event.guild_id,
        data: exception,
    });
    res.json(exception);
});
router.delete("/:event_id/exceptions/:exception_id", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const event = await findVisibleEvent(req);
    await assertCanManage(req.user_id, event.guild_id, event);
    const exception = event.exceptions.find((e) => e.event_exception_id === req.params.exception_id);
    if (!exception)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD_SCHEDULED_EVENT;
    event.exceptions = event.exceptions.filter((e) => e !== exception);
    await event.save();
    await (0, util_1.emitEvent)({
        event: "GUILD_SCHEDULED_EVENT_EXCEPTION_DELETE",
        guild_id: event.guild_id,
        data: exception,
    });
    res.sendStatus(204);
});
router.get("/:event_id", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const event = await findVisibleEvent(req);
    if (String(req.query.with_user_count) === "true")
        return res.json(await database_1.ScheduledEvents.serialize(event));
    res.json(event.toJSON());
});
router.patch("/:event_id", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const event = await findVisibleEvent(req);
    await assertCanManage(req.user_id, event.guild_id, event);
    if ([database_1.GuildScheduledEventStatus.COMPLETED, database_1.GuildScheduledEventStatus.CANCELED].includes(event.status))
        fail("status", "Cannot modify a completed or canceled event.", "GUILD_SCHEDULED_EVENT_INVALID_STATUS");
    const body = (req.body ?? {});
    const before = auditView({ ...event });
    const status = (body.status !== undefined ? Number(body.status) : event.status);
    const allowed = {
        [database_1.GuildScheduledEventStatus.SCHEDULED]: [database_1.GuildScheduledEventStatus.SCHEDULED, database_1.GuildScheduledEventStatus.ACTIVE, database_1.GuildScheduledEventStatus.CANCELED],
        [database_1.GuildScheduledEventStatus.ACTIVE]: [database_1.GuildScheduledEventStatus.ACTIVE, database_1.GuildScheduledEventStatus.COMPLETED],
    };
    if (!allowed[event.status]?.includes(status))
        fail("status", "Invalid status transition.", "GUILD_SCHEDULED_EVENT_INVALID_STATUS");
    await applyBody(req.user_id, event.guild_id, body, event, false);
    const stage = status !== event.status && event.entity_type === database_1.GuildScheduledEventEntityType.STAGE_INSTANCE && event.channel_id ? event.channel_id : null;
    if (stage) {
        const permission = await (0, util_1.getPermission)(req.user_id, event.guild_id, stage);
        if (!permission.has("MANAGE_CHANNELS") || !permission.has("MUTE_MEMBERS") || !permission.has("MOVE_MEMBERS"))
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MANAGE_CHANNELS");
    }
    if (body.image !== undefined) {
        if (event.image && body.image === null)
            await (0, util_1.deleteFile)(`/guild-events/${event.id}/${event.image}`).catch(() => undefined);
        event.image = body.image ? ((await (0, util_1.handleFile)(`/guild-events/${event.id}`, body.image)) ?? event.image) : null;
    }
    await event.save();
    if (stage && status === database_1.GuildScheduledEventStatus.ACTIVE && !(await database_1.StageInstances.get(stage)))
        await database_1.StageInstances.create(event.guild_id, stage, event.name, event.privacy_level, event.id);
    if (stage && status === database_1.GuildScheduledEventStatus.COMPLETED)
        await database_1.StageInstances.delete(stage);
    const fresh = await findEvent(event.guild_id, event.id);
    const data = fresh.status === event.status && status !== event.status
        ? await database_1.ScheduledEvents.setStatus(fresh, status)
        : await database_1.ScheduledEvents.publish(fresh, "GUILD_SCHEDULED_EVENT_UPDATE");
    await database_1.AuditLog.log({
        guild_id: event.guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_UPDATE,
        target_id: event.id,
        changes: database_1.AuditLog.diff(before, auditView({ ...fresh, status: data.status }), AUDITED_FIELDS),
        reason: req.headers["x-audit-log-reason"],
    });
    res.json(data);
});
router.delete("/:event_id", (0, middlewares_1.route)({
    responses: { 204: {}, 403: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const event = await findVisibleEvent(req);
    await assertCanManage(req.user_id, event.guild_id, event);
    const data = await database_1.ScheduledEvents.serialize(event);
    await database_1.GuildScheduledEvent.delete({ id: event.id });
    if (event.image)
        await (0, util_1.deleteFile)(`/guild-events/${event.id}/${event.image}`).catch(() => undefined);
    await (0, util_1.emitEvent)({ event: "GUILD_SCHEDULED_EVENT_DELETE", guild_id: event.guild_id, data });
    await database_1.AuditLog.log({
        guild_id: event.guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_DELETE,
        target_id: event.id,
        changes: database_1.AuditLog.diff(auditView(event), {}, AUDITED_FIELDS),
        reason: req.headers["x-audit-log-reason"],
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=scheduled-events.js.map