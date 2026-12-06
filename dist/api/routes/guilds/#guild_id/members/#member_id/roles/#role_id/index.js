"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const memberRoleAuthorization_1 = require("@spacebar/api/util/utility/memberRoleAuthorization");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({
    permission: "MANAGE_ROLES",
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, role_id } = req.params;
    const member_id = req.params.member_id === "@me" ? req.user_id : req.params.member_id;
    if (role_id === guild_id)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    await (0, memberRoleAuthorization_1.authorizeMemberRoleChanges)(req.user_id, guild_id, [role_id], []);
    await database_1.Member.removeRole(member_id, guild_id, role_id);
    const role = await database_1.Role.findOne({
        where: { id: role_id, guild_id },
        select: { id: true, name: true },
    });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_ROLE_UPDATE,
        target_id: member_id,
        changes: [{ key: "$remove", new_value: [{ id: role_id, name: role?.name }] }],
        reason: req.headers["x-audit-log-reason"],
    });
    res.sendStatus(204);
});
router.put("/", (0, middlewares_1.route)({
    permission: "MANAGE_ROLES",
    responses: {
        204: {},
        403: {},
    },
}), async (req, res) => {
    const { guild_id, role_id } = req.params;
    const member_id = req.params.member_id === "@me" ? req.user_id : req.params.member_id;
    if (role_id === guild_id)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    await (0, memberRoleAuthorization_1.authorizeMemberRoleChanges)(req.user_id, guild_id, [], [role_id]);
    await database_1.Member.addRole(member_id, guild_id, role_id);
    const role = await database_1.Role.findOne({
        where: { id: role_id, guild_id },
        select: { id: true, name: true },
    });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_ROLE_UPDATE,
        target_id: member_id,
        changes: [{ key: "$add", new_value: [{ id: role_id, name: role?.name }] }],
        reason: req.headers["x-audit-log-reason"],
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map