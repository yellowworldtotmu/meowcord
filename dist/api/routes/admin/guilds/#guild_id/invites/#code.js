"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Revoke an invite of any server. The vanity link can't be revoked here",
    responses: { 204: {} },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const code = req.params.code;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const invite = await database_1.Invite.findOne({ where: { code, guild_id } });
    if (!invite)
        throw new HTTPError_1.HTTPError("This server has no invite with that code", 404);
    if (invite.vanity_url)
        throw new HTTPError_1.HTTPError("The vanity link belongs to the server's settings, so its owner changes it there", 400);
    await database_1.Invite.delete({ code, guild_id });
    await Promise.all([
        database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.INVITE_DELETE,
            changes: database_1.AuditLog.diff(invite, {}, ["code", "channel_id", "inviter_id", "uses", "max_uses", "max_age", "temporary", "flags"]),
            reason: (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]),
        }),
        (0, util_1.emitEvent)({ event: "INVITE_DELETE", guild_id, data: { channel_id: invite.channel_id, guild_id, code } }),
    ]);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#code.js.map