"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminRoleUpdateSchema",
    description: "Edit a role's appearance and permissions in any server",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const role = await database_1.Role.findOneOrFail({
        where: { id: req.params.role_id, guild_id },
    });
    if (role.managed)
        throw new HTTPError_1.HTTPError("Integration-managed roles must be changed through their integration", 400);
    const body = req.body;
    if (body.name !== undefined && !body.name.trim())
        throw new HTTPError_1.HTTPError("Enter a role name", 400);
    const before = { ...role };
    role.assign({
        ...body,
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.color !== undefined ? { colors: { ...role.colors, primary_color: body.color } } : {}),
    });
    await role.save();
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.ROLE_UPDATE,
        target_id: role.id,
        changes: database_1.AuditLog.diff(before, role, Object.keys(body)),
    });
    await (0, util_1.emitEvent)({
        event: "GUILD_ROLE_UPDATE",
        guild_id,
        data: { guild_id, role },
    });
    res.json(role);
});
exports.default = router;
//# sourceMappingURL=#role_id.js.map