"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const roleAuthorization_1 = require("@spacebar/api/util/utility/roleAuthorization");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Role",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, role_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const role = await database_1.Role.findOneOrFail({
        where: { guild_id, id: role_id },
    });
    return res.json(role);
});
router.delete("/", (0, middlewares_1.route)({
    permission: "MANAGE_ROLES",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, role_id } = req.params;
    if (role_id === guild_id)
        throw new HTTPError_1.HTTPError("You can't delete the @everyone role");
    const deleted = await database_1.Role.findOneOrFail({ where: { id: role_id, guild_id } });
    (0, roleAuthorization_1.assertRoleEditable)(await (0, roleAuthorization_1.getRoleAuthority)(req.user_id, guild_id), deleted);
    await Promise.all([
        database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.ROLE_DELETE,
            target_id: role_id,
            changes: database_1.AuditLog.diff(deleted, {}, ["name", "permissions", "color", "colors", "hoist", "mentionable"]),
            reason: req.headers["x-audit-log-reason"],
        }),
        database_1.Role.delete({
            id: role_id,
            guild_id: guild_id,
        }),
        (0, util_1.emitEvent)({
            event: "GUILD_ROLE_DELETE",
            guild_id,
            data: {
                guild_id,
                role_id,
            },
        }),
    ]);
    res.sendStatus(204);
});
router.patch("/", (0, middlewares_1.route)({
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
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { role_id, guild_id } = req.params;
    const body = req.body;
    const role = await database_1.Role.findOneOrFail({
        where: { id: role_id, guild: { id: guild_id } },
    });
    const authority = await (0, roleAuthorization_1.getRoleAuthority)(req.user_id, guild_id);
    (0, roleAuthorization_1.assertRoleEditable)(authority, role, true);
    if (body.position !== undefined && body.position !== role.position) {
        (0, roleAuthorization_1.assertRoleEditable)(authority, role);
        (0, roleAuthorization_1.assertRolePosition)(authority, body.position);
    }
    const grantedPermissions = body.permissions === undefined ? undefined : (0, roleAuthorization_1.authorizeRolePermissions)(authority, body.permissions, role.permissions);
    const keys = ["name", "permissions", "color", "colors", "hoist", "mentionable", "icon", "unicode_emoji"];
    const before = Object.fromEntries(keys.map((key) => [key, role[key]]));
    const { icon, unicode_emoji, permissions, color, colors, ...rest } = body;
    role.assign(rest);
    if (permissions !== undefined)
        role.permissions = grantedPermissions;
    if (icon !== undefined)
        Object.assign(role, { icon: icon ? await (0, util_1.handleFile)(`/role-icons/${role_id}`, icon) : null });
    if (unicode_emoji !== undefined)
        Object.assign(role, { unicode_emoji: unicode_emoji || null });
    if (colors) {
        const primary_color = colors.primary_color ?? 0;
        Object.assign(role, {
            color: primary_color,
            colors: {
                primary_color,
                secondary_color: colors.secondary_color ?? undefined,
                tertiary_color: colors.tertiary_color ?? undefined,
            },
        });
    }
    else if (color !== undefined)
        Object.assign(role, { color, colors: { primary_color: color } });
    const changes = database_1.AuditLog.diff(before, role, [...keys]);
    await Promise.all([
        role.save(),
        changes.length &&
            database_1.AuditLog.log({
                guild_id,
                user_id: req.user_id,
                action_type: schemas_1.AuditLogEvents.ROLE_UPDATE,
                target_id: role_id,
                changes,
                reason: req.headers["x-audit-log-reason"],
            }),
        (0, util_1.emitEvent)({
            event: "GUILD_ROLE_UPDATE",
            guild_id,
            data: {
                guild_id,
                role,
            },
        }),
    ]);
    res.json(role);
});
exports.default = router;
//# sourceMappingURL=index.js.map