"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findJoinRequest = exports.needsManualApproval = exports.isApplyGuild = exports.UNKNOWN_JOIN_REQUEST = exports.APPLICATION_BYPASS_INVITE_FLAG = exports.JOIN_REQUEST_INTERVIEW_CHANNEL_FLAG = void 0;
exports.emitJoinRequest = emitJoinRequest;
exports.deleteJoinRequest = deleteJoinRequest;
exports.startJoinRequest = startJoinRequest;
exports.validateFormResponses = validateFormResponses;
exports.submitJoinRequest = submitJoinRequest;
exports.actionJoinRequest = actionJoinRequest;
exports.bulkActionJoinRequests = bulkActionJoinRequests;
exports.joinRequestGuildsForUser = joinRequestGuildsForUser;
exports.openInterview = openInterview;
exports.ackJoinRequest = ackJoinRequest;
exports.requireJoinRequestModerator = requireJoinRequestModerator;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const automod_1 = require("./automod");
exports.JOIN_REQUEST_INTERVIEW_CHANNEL_FLAG = 1 << 16;
exports.APPLICATION_BYPASS_INVITE_FLAG = 1 << 3;
exports.UNKNOWN_JOIN_REQUEST = new util_1.ApiError("Unknown Guild Join Request", 10075, 404);
const isApplyGuild = (features) => features.includes("MEMBER_VERIFICATION_GATE_ENABLED") && features.includes("MEMBER_VERIFICATION_MANUAL_APPROVAL");
exports.isApplyGuild = isApplyGuild;
const needsManualApproval = (fields) => !!fields?.some((field) => field.field_type !== "TERMS");
exports.needsManualApproval = needsManualApproval;
const relations = { user: true, actioned_by: true };
const findJoinRequest = (where) => database_1.GuildJoinRequest.findOne({ where, relations });
exports.findJoinRequest = findJoinRequest;
async function emitJoinRequest(event, request, moderatorEvent = event) {
    const { guild_id, application_status: status, user_id } = request;
    await Promise.all([
        (0, util_1.emitEvent)({
            event,
            user_id,
            data: { guild_id, status, request: request.toJSON("self") },
        }),
        status === "STARTED"
            ? null
            : (0, util_1.emitEvent)({
                event: moderatorEvent,
                guild_id,
                data: { guild_id, status, request: request.toJSON("moderator") },
            }),
    ]);
}
async function deleteJoinRequest(request) {
    await database_1.GuildJoinRequest.delete({ id: request.id });
    const data = { guild_id: request.guild_id, id: request.id, user_id: request.user_id };
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "GUILD_JOIN_REQUEST_DELETE",
            user_id: request.user_id,
            data,
        }),
        request.application_status === "STARTED"
            ? null
            : (0, util_1.emitEvent)({
                event: "GUILD_JOIN_REQUEST_DELETE",
                guild_id: request.guild_id,
                data,
            }),
    ]);
}
async function startJoinRequest(guild_id, user_id, reset = false) {
    const existing = await (0, exports.findJoinRequest)({ guild_id, user_id });
    if (existing && existing.application_status !== "APPROVED" && !reset)
        return existing;
    if (existing && existing.application_status !== "STARTED")
        await (0, util_1.emitEvent)({
            event: "GUILD_JOIN_REQUEST_DELETE",
            guild_id,
            data: { guild_id, id: existing.id, user_id },
        });
    const request = existing ?? database_1.GuildJoinRequest.create({ guild_id, user_id });
    Object.assign(request, {
        application_status: "STARTED",
        created_at: new Date(),
        form_responses: [],
        actioned_at: null,
        actioned_by_id: null,
        actioned_by: null,
        rejection_reason: null,
        last_seen: null,
    });
    await request.save();
    request.user ??= (await database_1.User.findOne({ where: { id: user_id } })) ?? undefined;
    await emitJoinRequest("GUILD_JOIN_REQUEST_CREATE", request);
    return request;
}
function validateFormResponses(fields, submitted) {
    const answers = Array.isArray(submitted) ? submitted : [];
    const errors = {};
    const responses = fields.map((field, index) => {
        const answer = answers.find((candidate) => candidate?.field_type === field.field_type && candidate?.label === field.label) ?? answers[index];
        const raw = answer?.response;
        const response = (() => {
            if (raw == null || raw === "")
                return null;
            if (field.field_type === "TERMS")
                return raw === true ? true : null;
            if (field.field_type === "MULTIPLE_CHOICE") {
                const choices = field.choices ?? field.values ?? [];
                return Number.isInteger(raw) && raw >= 0 && raw < choices.length ? raw : null;
            }
            if (typeof raw !== "string")
                return null;
            const max = field.field_type === "PARAGRAPH" ? 1000 : 150;
            if (raw.length > max)
                errors[`form_fields.${index}.response`] = {
                    code: "BASE_TYPE_MAX_LENGTH",
                    message: `Must be ${max} or fewer in length.`,
                };
            return raw.trim() || null;
        })();
        if (field.required && response == null)
            errors[`form_fields.${index}.response`] ??= {
                code: "BASE_TYPE_REQUIRED",
                message: "This field is required",
            };
        return { ...field, response };
    });
    if (Object.keys(errors).length)
        throw (0, util_1.FieldErrors)(errors);
    return responses;
}
async function submitJoinRequest(guild, user_id, form_fields) {
    const fields = guild.member_verification?.form_fields ?? [];
    const form_responses = validateFormResponses(fields, form_fields);
    const existing = await (0, exports.findJoinRequest)({ guild_id: guild.id, user_id });
    const isMember = await database_1.Member.exists({ where: { id: user_id, guild_id: guild.id } });
    if (!existing && !isMember)
        throw exports.UNKNOWN_JOIN_REQUEST;
    if (existing?.application_status === "APPROVED" && isMember)
        return existing;
    if (existing?.application_status === "REJECTED")
        throw new util_1.ApiError("Your application was rejected, reset it before applying again", 150023, 403);
    const request = existing ?? database_1.GuildJoinRequest.create({ guild_id: guild.id, user_id, created_at: new Date() });
    const wasSubmitted = request.application_status === "SUBMITTED";
    request.form_responses = form_responses;
    request.application_status = "SUBMITTED";
    await request.save();
    request.user ??= (await database_1.User.findOne({ where: { id: user_id } })) ?? undefined;
    await emitJoinRequest(existing ? "GUILD_JOIN_REQUEST_UPDATE" : "GUILD_JOIN_REQUEST_CREATE", request, wasSubmitted ? "GUILD_JOIN_REQUEST_UPDATE" : "GUILD_JOIN_REQUEST_CREATE");
    return request;
}
async function actionJoinRequest(request, moderator_id, action, rejection_reason) {
    if (request.application_status === "STARTED")
        throw new util_1.ApiError("This application has not been submitted yet", 150023, 400);
    const { guild_id, user_id } = request;
    const member = await database_1.Member.findOne({
        where: { id: user_id, guild_id },
        relations: { user: true, roles: true },
    });
    if (action === "APPROVED") {
        if (member?.pending) {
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
        }
        else if (!member) {
            if (await database_1.Ban.exists({ where: { guild_id, user_id } }))
                throw new util_1.ApiError("This user is banned from the server", 150023, 400);
            await database_1.Member.addToGuild(user_id, guild_id, false, { join_source_type: 5, pending: false });
            await (0, automod_1.onGuildMemberJoin)(guild_id, user_id);
        }
    }
    else if (member?.pending)
        await database_1.Member.removeFromGuild(user_id, guild_id);
    request.application_status = action;
    request.actioned_at = new Date();
    request.actioned_by_id = moderator_id;
    request.actioned_by = (await database_1.User.findOne({ where: { id: moderator_id } })) ?? null;
    request.rejection_reason = action === "REJECTED" ? (rejection_reason?.trim().slice(0, 160) ?? null) || null : null;
    request.last_seen = null;
    await request.save();
    await emitJoinRequest("GUILD_JOIN_REQUEST_UPDATE", request);
    return request;
}
async function bulkActionJoinRequests(guild_id, moderator_id, action) {
    const requests = await database_1.GuildJoinRequest.find({
        where: { guild_id, application_status: "SUBMITTED" },
        relations,
    });
    for (const request of requests)
        await actionJoinRequest(request, moderator_id, action).catch((error) => console.error("[JoinRequests] bulk action failed", request.id, error));
    return requests.length;
}
async function joinRequestGuildsForUser(user_id) {
    const requests = await database_1.GuildJoinRequest.find({
        where: { user_id, application_status: (0, typeorm_1.Not)((0, typeorm_1.In)(["APPROVED"])) },
        select: { guild_id: true },
    });
    if (!requests.length)
        return [];
    const memberOf = new Set((await database_1.Member.find({
        where: { id: user_id, guild_id: (0, typeorm_1.In)(requests.map((r) => r.guild_id)) },
        select: { guild_id: true },
    })).map((m) => m.guild_id));
    const guilds = await database_1.Guild.find({
        where: { id: (0, typeorm_1.In)(requests.map((r) => r.guild_id).filter((id) => !memberOf.has(id))) },
    });
    return guilds.map((guild) => ({
        id: guild.id,
        name: guild.name,
        icon: guild.icon ?? null,
        splash: guild.splash ?? null,
        discovery_splash: guild.discovery_splash ?? null,
        banner: guild.banner ?? null,
        description: guild.description ?? null,
        features: guild.features,
        approximate_member_count: guild.member_count ?? 0,
    }));
}
async function openInterview(request, moderator_id) {
    const existing = await database_1.Channel.findOne({
        where: { id: request.id },
        relations: { recipients: true },
    });
    if (existing) {
        if (!existing.recipients?.some((recipient) => recipient.user_id === moderator_id)) {
            await database_1.Recipient.create({
                channel_id: existing.id,
                user_id: moderator_id,
                closed: false,
            }).save();
            existing.recipients = [...(existing.recipients ?? []), database_1.Recipient.create({ channel_id: existing.id, user_id: moderator_id, closed: false })];
            const dto = await util_1.DmChannelDTO.from(existing);
            await (0, util_1.emitEvent)({
                event: "CHANNEL_CREATE",
                data: dto.excludedRecipients([moderator_id]),
                user_id: moderator_id,
            });
            for (const recipient of existing.recipients.filter((r) => r.user_id !== moderator_id))
                await (0, util_1.emitEvent)({
                    event: "CHANNEL_RECIPIENT_ADD",
                    channel_id: existing.id,
                    data: { channel_id: existing.id, user: await database_1.User.getPublicUser(moderator_id) },
                });
        }
        return util_1.DmChannelDTO.from(existing);
    }
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: request.guild_id },
        select: { id: true, name: true },
    });
    const recipients = [request.user_id, moderator_id];
    const channel = await database_1.Channel.create({
        id: request.id,
        name: guild.name,
        type: schemas_1.ChannelType.GROUP_DM,
        owner_id: moderator_id,
        created_at: new Date(),
        flags: exports.JOIN_REQUEST_INTERVIEW_CHANNEL_FLAG,
        nsfw: false,
        recipients: recipients.map((user_id) => database_1.Recipient.create({ user_id, closed: false })),
    }).save();
    const dto = await util_1.DmChannelDTO.from(channel);
    for (const user_id of recipients)
        await (0, util_1.emitEvent)({ event: "CHANNEL_CREATE", data: dto.excludedRecipients([user_id]), user_id });
    request.interview_channel_id = channel.id;
    await request.save();
    await emitJoinRequest("GUILD_JOIN_REQUEST_UPDATE", request);
    return dto;
}
async function ackJoinRequest(guild_id, user_id) {
    const request = await (0, exports.findJoinRequest)({ guild_id, user_id });
    if (!request)
        throw exports.UNKNOWN_JOIN_REQUEST;
    if (request.application_status !== "APPROVED" || request.last_seen)
        return request;
    request.last_seen = new Date();
    await request.save();
    await (0, util_1.emitEvent)({
        event: "GUILD_JOIN_REQUEST_UPDATE",
        user_id,
        data: { guild_id, status: request.application_status, request: request.toJSON("self") },
    });
    return request;
}
async function requireJoinRequestModerator(guild_id, user_id) {
    const permission = await (0, util_1.getPermission)(user_id, guild_id).catch(() => null);
    if (!permission?.has("KICK_MEMBERS"))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("KICK_MEMBERS");
}
//# sourceMappingURL=joinRequests.js.map