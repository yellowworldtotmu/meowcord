"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_TIMEOUT_MS = 28 * 24 * 60 * 60 * 1000;
const loadTarget = async (req) => {
    const guild_id = req.params.guild_id;
    const member_id = req.params.member_id;
    const guild = await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, owner_id: true, federated_instance: true } });
    if (!guild)
        throw new HTTPError_1.HTTPError("Unknown server", 404);
    (0, federatedAdmin_1.assertMirrorGuildEditable)(guild);
    const member = await database_1.Member.findOne({ where: { id: member_id, guild_id }, relations: { roles: true, user: true } });
    if (!member)
        throw new HTTPError_1.HTTPError("This account isn't a member of the server", 404);
    await (0, util_1.assertCanActOnUser)(req, member_id);
    return { guild, member, guild_id, member_id };
};
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminGuildMemberUpdateSchema",
    description: "Change a member's nickname, roles or timeout in any server",
}), async (req, res) => {
    const body = req.body;
    const { guild, member, guild_id, member_id } = await loadTarget(req);
    const reason = (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]);
    const before = {
        nick: member.nick ?? null,
        communication_disabled_until: member.communication_disabled_until?.toISOString() ?? null,
    };
    const rolesBefore = member.roles.map((role) => role.id).filter((id) => id !== guild_id);
    if (body.nick !== undefined)
        member.nick = body.nick?.trim() || undefined;
    if (body.roles !== undefined) {
        const requested = [...new Set(body.roles.filter((id) => id !== guild_id))];
        const roles = await database_1.Role.find({ where: { guild_id, id: (0, typeorm_1.In)([...new Set([...requested, ...rolesBefore, guild_id])]) } });
        const byId = new Map(roles.map((role) => [role.id, role]));
        const missing = requested.filter((id) => !byId.has(id));
        if (missing.length)
            throw new HTTPError_1.HTTPError(`These roles aren't in the server: ${missing.join(", ")}`, 400);
        const changed = [...requested.filter((id) => !rolesBefore.includes(id)), ...rolesBefore.filter((id) => !requested.includes(id))];
        if (changed.some((id) => byId.get(id)?.managed))
            throw new HTTPError_1.HTTPError("Integration-managed roles must be changed through their integration", 400);
        member.roles = [...requested, guild_id].map((id) => byId.get(id)).filter((role) => !!role);
    }
    if (body.communication_disabled_until !== undefined) {
        const until = body.communication_disabled_until === null ? null : new Date(body.communication_disabled_until);
        if (until && Number.isNaN(until.getTime()))
            throw new HTTPError_1.HTTPError("communication_disabled_until must be a date", 400);
        if (until && until.getTime() > Date.now() + MAX_TIMEOUT_MS + 60_000)
            throw new HTTPError_1.HTTPError("Timeouts can last at most 28 days", 400);
        if (until && until.getTime() > Date.now()) {
            if (guild.owner_id === member_id)
                throw new HTTPError_1.HTTPError("The server owner can't be timed out", 400);
            const permissions = util_2.Permissions.rolePermission(member.roles);
            if ((permissions & util_2.Permissions.FLAGS.ADMINISTRATOR) === util_2.Permissions.FLAGS.ADMINISTRATOR)
                throw new HTTPError_1.HTTPError("Members with the Administrator permission ignore timeouts. Remove the role that grants it first", 400);
        }
        member.communication_disabled_until = until && until.getTime() > Date.now() ? until : null;
    }
    await member.save();
    if (member.communication_disabled_until)
        await database_1.VoiceChannels.move(guild_id, member_id, null).catch(() => undefined);
    const roles = member.roles.map((role) => role.id).filter((id) => id !== guild_id);
    await (0, util_2.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data: { ...member.toPublicMember(), guild_id, user: member.user.toPublicUser(), roles },
    });
    const after = {
        nick: member.nick ?? null,
        communication_disabled_until: member.communication_disabled_until?.toISOString() ?? null,
    };
    const changes = database_1.AuditLog.diff(before, after, ["nick", "communication_disabled_until"]);
    if (changes.length)
        await database_1.AuditLog.log({ guild_id, user_id: req.user_id, action_type: schemas_1.AuditLogEvents.MEMBER_UPDATE, target_id: member_id, changes, reason });
    const added = roles.filter((id) => !rolesBefore.includes(id));
    const removed = rolesBefore.filter((id) => !roles.includes(id));
    if (added.length || removed.length) {
        const names = new Map((await database_1.Role.find({ where: { guild_id, id: (0, typeorm_1.In)([...added, ...removed]) }, select: { id: true, name: true } })).map((role) => [role.id, role.name]));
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
    res.json({ id: member_id, nick: after.nick, roles, communication_disabled_until: after.communication_disabled_until });
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Remove a member from any server. They can join again with an invite",
    responses: { 204: {} },
}), async (req, res) => {
    const { guild, guild_id, member_id } = await loadTarget(req);
    if (guild.owner_id === member_id)
        throw new HTTPError_1.HTTPError("Transfer the server to someone else before removing its owner", 400);
    await database_1.Member.removeFromGuild(member_id, guild_id);
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_KICK,
        target_id: member_id,
        reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#member_id.js.map