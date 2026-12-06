"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const roleAuthorization_1 = require("@spacebar/api/util/utility/roleAuthorization");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const roles = await database_1.Role.find({ where: { guild_id: guild_id } });
    return res.json(roles);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "RoleModifySchema",
    permission: "MANAGE_ROLES",
    responses: {
        200: {
            body: "Role",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const body = req.body;
    const authority = await (0, roleAuthorization_1.getRoleAuthority)(req.user_id, guild_id);
    const position = body.position ?? 1;
    (0, roleAuthorization_1.assertRolePosition)(authority, position, true);
    const role_count = await database_1.Role.count({ where: { guild_id } });
    const { maxRoles } = util_1.Config.get().limits.guild;
    if (role_count >= maxRoles)
        throw util_1.DiscordApiErrors.MAXIMUM_ROLES.withParams(maxRoles);
    const everyoneRole = await database_1.Role.findOne({ where: { id: guild_id, guild_id } });
    const role_id = util_1.Snowflake.generate();
    const role = database_1.Role.create({
        // values before ...body are default and can be overridden
        hoist: false,
        mentionable: false,
        ...body,
        position,
        guild_id: guild_id,
        managed: false,
        permissions: (0, roleAuthorization_1.authorizeRolePermissions)(authority, body.permissions ?? everyoneRole?.permissions ?? "0"),
        tags: undefined,
        icon: body.icon ? await (0, util_1.handleFile)(`/role-icons/${role_id}`, body.icon) : undefined,
        unicode_emoji: body.unicode_emoji || undefined,
        id: role_id,
        color: body.colors?.primary_color || body.color || 0,
        colors: {
            primary_color: body.colors?.primary_color || body.color || 0,
            secondary_color: body.colors?.secondary_color || undefined, // gradient
            tertiary_color: body.colors?.tertiary_color || undefined, // "holographic"
        },
    });
    await Promise.all([
        role.save(),
        // Move all existing roles up one position, to accommodate the new role
        database_1.Role.createQueryBuilder("roles")
            .where({
            guild: { id: guild_id },
            name: (0, typeorm_1.Not)("@everyone"),
            id: (0, typeorm_1.Not)(role.id),
        })
            .update({ position: () => "position + 1" })
            .execute(),
        database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.ROLE_CREATE,
            target_id: role.id,
            changes: database_1.AuditLog.diff({}, role, ["name", "permissions", "color", "colors", "hoist", "mentionable", "icon", "unicode_emoji"]),
            reason: req.headers["x-audit-log-reason"],
        }),
        (0, util_1.emitEvent)({
            event: "GUILD_ROLE_CREATE",
            guild_id,
            data: {
                guild_id,
                role: role,
            },
        }),
    ]);
    res.json(role);
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "RolePositionUpdateSchema",
    permission: "MANAGE_ROLES",
    responses: {
        200: {
            body: "RoleListResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    await (0, roleAuthorization_1.authorizeRolePositions)(req.user_id, guild_id, body);
    await Promise.all(body.map(async (x) => database_1.Role.update({ guild_id, id: x.id }, { position: x.position })));
    const roles = body.length ? await database_1.Role.find({ where: { id: (0, typeorm_1.In)(body.map((x) => x.id)), guild_id } }) : [];
    res.json(await database_1.Role.find({ where: { guild_id }, order: { position: "ASC" } }));
    await Promise.all(roles.map((x) => (0, util_1.emitEvent)({
        event: "GUILD_ROLE_UPDATE",
        guild_id,
        data: {
            guild_id,
            role: x,
        },
    })));
});
exports.default = router;
//# sourceMappingURL=index.js.map