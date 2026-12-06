"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const HTTPError_1 = require("lambert-server/HTTPError");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List server roles and available permission flags",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    res.json({
        roles: await database_1.Role.find({ where: { guild_id }, order: { position: "DESC" }, take: 1000 }),
        permissions: Object.entries(util_1.Permissions.FLAGS).map(([name, value]) => ({
            name,
            value: value.toString(),
        })),
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminRoleCreateSchema",
    description: "Create a role in any server",
    responses: { 201: { body: "Role" } },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const body = req.body;
    const name = body.name.trim();
    if (!name)
        throw new HTTPError_1.HTTPError("Enter a role name", 400);
    const permissions = BigInt(body.permissions ?? "0");
    const allowedPermissions = Object.values(util_1.Permissions.FLAGS).reduce((bits, flag) => bits | flag, 0n);
    if (permissions < 0n || (permissions & ~allowedPermissions) !== 0n)
        throw new HTTPError_1.HTTPError("Permissions contain unsupported flags", 400);
    const role = await database_1.Guild.getRepository().manager.transaction(async (manager) => {
        await manager.findOneOrFail(database_1.Guild, {
            where: { id: guild_id },
            lock: { mode: "pessimistic_write" },
        });
        const { maxRoles } = util_1.Config.get().limits.guild;
        if ((await manager.count(database_1.Role, { where: { guild_id } })) >= maxRoles)
            throw util_1.DiscordApiErrors.MAXIMUM_ROLES.withParams(maxRoles);
        const created = database_1.Role.create({
            id: util_1.Snowflake.generate(),
            guild_id,
            name,
            permissions: permissions.toString(),
            position: 1,
            color: body.color ?? 0,
            colors: { primary_color: body.color ?? 0 },
            hoist: body.hoist ?? false,
            mentionable: body.mentionable ?? false,
            managed: false,
        });
        await manager
            .createQueryBuilder()
            .update(database_1.Role)
            .set({ position: () => "position + 1" })
            .where("guild_id = :guild_id AND id != :guild_id", { guild_id })
            .execute();
        return manager.save(created);
    });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.ROLE_CREATE,
        target_id: role.id,
        changes: database_1.AuditLog.diff({}, role, ["name", "permissions", "color", "colors", "hoist", "mentionable"]),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.emitEvent)({
        event: "GUILD_ROLE_CREATE",
        guild_id,
        data: { guild_id, role },
    });
    res.status(201).json(role);
});
exports.default = router;
//# sourceMappingURL=index.js.map