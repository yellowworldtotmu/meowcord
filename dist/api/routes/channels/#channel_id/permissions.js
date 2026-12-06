"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/:overwrite_id", (0, middlewares_1.route)({
    requestBody: "ChannelPermissionOverwriteSchema",
    permission: "MANAGE_ROLES",
    responses: {
        204: {},
        404: {},
        501: {},
        400: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { channel_id, overwrite_id } = req.params;
    const body = req.body;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (!channel.guild_id)
        throw new HTTPError_1.HTTPError("Channel not found", 404);
    channel.position = await database_1.Channel.calculatePosition(channel_id, channel.guild_id, channel.guild);
    if (body.type === schemas_1.ChannelPermissionOverwriteType.role) {
        if (!(await database_1.Role.count({ where: { id: overwrite_id, guild_id: channel.guild_id } })))
            throw new HTTPError_1.HTTPError("role not found", 404);
    }
    else if (body.type === schemas_1.ChannelPermissionOverwriteType.member) {
        if (!(await database_1.Member.count({ where: { id: overwrite_id, guild_id: channel.guild_id } })))
            throw new HTTPError_1.HTTPError("user not found", 404);
    }
    else
        throw new HTTPError_1.HTTPError("type not supported", 501);
    const requested = { id: overwrite_id, allow: String(body.allow || "0"), deny: String(body.deny || "0") };
    (0, util_1.assertOverwriteChanges)(req.permission, channel.permission_overwrites, [...(channel.permission_overwrites ?? []).filter((x) => x.id !== overwrite_id), requested], true);
    let overwrite = channel.permission_overwrites?.find((x) => x.id === overwrite_id);
    const before = overwrite ? { ...overwrite } : undefined;
    if (!overwrite) {
        overwrite = {
            id: overwrite_id,
            type: body.type,
            allow: "0",
            deny: "0",
        };
        channel.permission_overwrites?.push(overwrite);
    }
    overwrite.allow = String(BigInt(requested.allow));
    overwrite.deny = String(BigInt(requested.deny));
    await Promise.all([
        channel.save(),
        (0, util_2.emitEvent)({
            event: "CHANNEL_UPDATE",
            channel_id,
            data: channel.toJSON(),
        }),
        database_1.AuditLog.log({
            guild_id: channel.guild_id,
            user_id: req.user_id,
            action_type: before ? schemas_1.AuditLogEvents.CHANNEL_OVERWRITE_UPDATE : schemas_1.AuditLogEvents.CHANNEL_OVERWRITE_CREATE,
            target_id: channel_id,
            changes: before ? database_1.AuditLog.diff(before, overwrite, ["allow", "deny"]) : database_1.AuditLog.diff({}, overwrite, ["id", "type", "allow", "deny"]),
            options: { id: overwrite_id, type: String(overwrite.type) },
            reason: req.headers["x-audit-log-reason"],
        }),
    ]);
    return res.sendStatus(204);
});
router.delete("/:overwrite_id", (0, middlewares_1.route)({ permission: "MANAGE_ROLES", responses: { 204: {}, 404: {} } }), async (req, res) => {
    const { channel_id, overwrite_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (!channel.guild_id)
        throw new HTTPError_1.HTTPError("Channel not found", 404);
    const removed = channel.permission_overwrites?.find((x) => x.id === overwrite_id);
    (0, util_1.assertOverwriteChanges)(req.permission, channel.permission_overwrites, channel.permission_overwrites?.filter((x) => x.id !== overwrite_id) ?? [], true);
    channel.permission_overwrites = channel.permission_overwrites?.filter((x) => x.id !== overwrite_id);
    if (removed)
        await database_1.AuditLog.log({
            guild_id: channel.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.CHANNEL_OVERWRITE_DELETE,
            target_id: channel_id,
            changes: database_1.AuditLog.diff(removed, {}, ["id", "type", "allow", "deny"]),
            options: { id: overwrite_id, type: String(removed.type) },
            reason: req.headers["x-audit-log-reason"],
        });
    await Promise.all([
        channel.save(),
        (0, util_2.emitEvent)({
            event: "CHANNEL_UPDATE",
            channel_id,
            data: channel.toJSON(),
        }),
    ]);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=permissions.js.map