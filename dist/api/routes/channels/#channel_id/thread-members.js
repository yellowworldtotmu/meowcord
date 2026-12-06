"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
const getThread = async (channel_id) => {
    const thread = await database_1.Channel.findOne({ where: { id: channel_id } });
    if (!thread?.isThread())
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    return thread;
};
const withMembers = async (members, guild_id) => {
    const guildMembers = await database_1.Member.find({
        where: { guild_id, id: (0, typeorm_1.In)(members.map((m) => m.user_id)) },
        relations: { user: true, roles: true },
    });
    const byId = new Map(guildMembers.map((m) => [m.id, m]));
    return members.map((m) => {
        const member = byId.get(m.user_id);
        return {
            ...m.toJSON(),
            ...(member
                ? {
                    member: {
                        ...member.toPublicMember(),
                        roles: member.roles.filter((r) => r.id !== guild_id).map((r) => r.id),
                    },
                }
                : {}),
        };
    });
};
router.get("/", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const { with_member, after, limit } = req.query;
    const thread = await getThread(channel_id);
    const members = await database_1.ThreadMember.find({
        where: { id: thread.id, ...(after ? { user_id: (0, typeorm_1.MoreThan)(after) } : {}) },
        order: { user_id: "ASC" },
        take: Math.min(Number(limit) || 100, 100),
    });
    if (with_member === "true")
        return res.json(await withMembers(members, thread.guild_id));
    return res.json(members.map((m) => m.toJSON()));
});
router.get("/:user_id", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {}, 404: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const user_id = req.params.user_id === "@me" ? req.user_id : req.params.user_id;
    const thread = await getThread(channel_id);
    const member = await database_1.ThreadMember.findOne({ where: { id: thread.id, user_id } });
    if (!member)
        throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
    if (req.query.with_member === "true")
        return res.json((await withMembers([member], thread.guild_id))[0]);
    return res.json(member.toJSON());
});
const addMember = async (req, res) => {
    const { channel_id } = req.params;
    const self = req.params.user_id === "@me" || req.params.user_id === req.user_id;
    const user_id = self ? req.user_id : req.params.user_id;
    const thread = await getThread(channel_id);
    if (thread.thread_metadata?.archived) {
        if (thread.thread_metadata.locked && !req.permission.hasWithMfa("MANAGE_THREADS"))
            throw util_1.DiscordApiErrors.THREAD_IS_LOCKED;
    }
    if (!self) {
        req.permission.hasThrow("SEND_MESSAGES_IN_THREADS");
        if (thread.isPrivateThread() && !thread.thread_metadata?.invitable && thread.owner_id !== req.user_id && !req.permission.hasWithMfa("MANAGE_THREADS"))
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        if (!(await (0, util_1.getPermission)(user_id, thread.guild_id, thread.parent_id)).has("VIEW_CHANNEL"))
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    }
    else if (thread.isPrivateThread() && !(await database_1.ThreadMember.existsBy({ id: thread.id, user_id })) && !req.permission.hasWithMfa("MANAGE_THREADS")) {
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    }
    await database_1.ThreadMember.join(thread, user_id, self ? database_1.ThreadMemberFlags.HAS_INTERACTED : database_1.ThreadMemberFlags.NONE);
    return res.sendStatus(204);
};
router.post("/:user_id", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 204: {}, 403: {} } }), addMember);
router.put("/:user_id", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 204: {}, 403: {} } }), addMember);
router.delete("/:user_id", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 204: {}, 403: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const self = req.params.user_id === "@me" || req.params.user_id === req.user_id;
    const user_id = self ? req.user_id : req.params.user_id;
    const thread = await getThread(channel_id);
    if (!self && !(thread.isPrivateThread() && thread.owner_id === req.user_id) && !req.permission.hasWithMfa("MANAGE_THREADS"))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (thread.thread_metadata?.archived && !self)
        throw util_1.DiscordApiErrors.CANNOT_EDIT_ARCHIVED_THREAD;
    await database_1.ThreadMember.leave(thread, user_id);
    return res.sendStatus(204);
});
router.patch("/@me/settings", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const thread = await getThread(channel_id);
    const body = req.body;
    const member = await database_1.ThreadMember.findOne({ where: { id: thread.id, user_id: req.user_id } });
    if (!member)
        throw new HTTPError_1.HTTPError("You are not member of this thread", 403);
    if (body.flags !== undefined)
        member.flags = Number(body.flags);
    if (body.muted !== undefined)
        member.muted = !!body.muted;
    if (body.mute_config !== undefined)
        member.mute_config = body.mute_config
            ? {
                end_time: body.mute_config.end_time ? new Date(body.mute_config.end_time) : undefined,
                selected_time_window: body.mute_config.selected_time_window,
            }
            : undefined;
    await member.save();
    await (0, util_1.emitEvent)({
        event: "THREAD_MEMBER_UPDATE",
        data: { ...member.toJSON(), guild_id: thread.guild_id },
        user_id: req.user_id,
    });
    return res.json(member.toJSON());
});
exports.default = router;
//# sourceMappingURL=thread-members.js.map