"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const loadGuild = async (req) => {
    const guild = await database_1.Guild.findOne({ where: { id: req.params.guild_id }, select: { id: true, owner_id: true, federated_instance: true } });
    if (!guild)
        throw new HTTPError_1.HTTPError("Unknown server", 404);
    (0, federatedAdmin_1.assertMirrorGuildEditable)(guild);
    await (0, util_1.assertCanActOnUser)(req, req.params.user_id);
    return guild;
};
router.put("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "BanCreateSchema",
    description: "Ban an account from any server, removing it if it is a member and optionally deleting its recent messages",
    responses: { 204: {} },
}), async (req, res) => {
    const guild = await loadGuild(req);
    const user_id = req.params.user_id;
    const body = (req.body ?? {});
    if (guild.owner_id === user_id)
        throw new HTTPError_1.HTTPError("Transfer the server to someone else before banning its owner", 400);
    if (user_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't ban yourself", 400);
    const reason = (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]) ?? body.reason?.trim();
    const banned = await (0, util_1.banUser)({
        guild_id: guild.id,
        user_id,
        executor_id: req.user_id,
        reason: reason || undefined,
        delete_message_seconds: (0, util_1.banDeleteSeconds)(body),
    });
    if (!banned)
        throw new HTTPError_1.HTTPError("This account is already banned from the server", 409);
    res.sendStatus(204);
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Lift a ban in any server",
    responses: { 204: {} },
}), async (req, res) => {
    const guild = await loadGuild(req);
    const user_id = req.params.user_id;
    const ban = await database_1.Ban.findOne({ where: { guild_id: guild.id, user_id }, select: { id: true, user_id: true, executor_id: true } });
    if (!ban || ban.executor_id === user_id)
        throw new HTTPError_1.HTTPError("This account isn't banned from the server", 404);
    const user = await database_1.User.getPublicUser(user_id);
    await database_1.Ban.delete({ guild_id: guild.id, user_id });
    await Promise.all([
        database_1.AuditLog.log({
            guild_id: guild.id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.MEMBER_BAN_REMOVE,
            target_id: user_id,
            reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
        }),
        (0, util_2.emitEvent)({ event: "GUILD_BAN_REMOVE", data: { guild_id: guild.id, user }, guild_id: guild.id }),
    ]);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#user_id.js.map