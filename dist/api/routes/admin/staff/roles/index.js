"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeStaffRole = exports.MAX_STAFF_ROLES = void 0;
exports.listStaffRoles = listStaffRoles;
exports.refreshStaffRoles = refreshStaffRoles;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
exports.MAX_STAFF_ROLES = 50;
const serializeStaffRole = (role) => ({
    id: String(role.id),
    name: role.name,
    color: role.color ?? null,
    rights: String(role.rights ?? "0"),
    position: Number(role.position),
    show_badge: Boolean(role.show_badge),
    created_at: role.created_at,
});
exports.serializeStaffRole = serializeStaffRole;
async function listStaffRoles() {
    const [roles, members] = await Promise.all([
        database_1.StaffRole.find({ order: { position: "DESC", id: "ASC" } }),
        database_1.StaffRoleMember.find({ select: { user_id: true, role_id: true, assigned_by: true, assigned_at: true } }),
    ]);
    const userIds = [...new Set(members.map((member) => String(member.user_id)))];
    const users = userIds.length
        ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(userIds) }, select: { id: true, username: true, discriminator: true, global_name: true, avatar: true, rights: true } })
        : [];
    const byId = new Map(users.map((user) => [String(user.id), user]));
    return roles.map((role) => ({
        ...(0, exports.serializeStaffRole)(role),
        members: members
            .filter((member) => String(member.role_id) === String(role.id))
            .map((member) => {
            const user = byId.get(String(member.user_id));
            return {
                id: String(member.user_id),
                username: user?.username ?? null,
                discriminator: user?.discriminator ?? null,
                global_name: user?.global_name ?? null,
                avatar: user?.avatar ?? null,
                operator: user ? (BigInt(user.rights ?? 0) & util_1.Rights.FLAGS.OPERATOR) !== 0n : false,
                assigned_by: member.assigned_by ? String(member.assigned_by) : null,
                assigned_at: member.assigned_at,
            };
        }),
    }));
}
async function refreshStaffRoles() {
    (0, util_1.invalidateStaffRoles)();
    return (0, util_1.loadStaffRoles)(true);
}
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    description: "Staff roles, highest first, with their members, the caller's own level and the rights a role can hold",
}), async (req, res) => {
    const snap = await (0, util_1.loadStaffRoles)();
    const level = (0, util_1.actorLevel)((0, util_2.staffActor)(req), snap);
    res.json({
        roles: await listStaffRoles(),
        level: level === util_1.OPERATOR_LEVEL ? null : level,
        operator: level === util_1.OPERATOR_LEVEL,
        assignable_rights: util_2.ASSIGNABLE_RIGHTS.toString(),
        grantable_rights: (req.rights.bitfield & util_2.ASSIGNABLE_RIGHTS).toString(),
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    requestBody: "AdminStaffRoleCreateSchema",
    description: "Create a staff role below your own highest role, with rights you hold yourself",
}), async (req, res) => {
    const body = req.body;
    const name = body.name.trim();
    if (!name)
        throw new HTTPError_1.HTTPError("Give the role a name", 400);
    const snap = await (0, util_1.loadStaffRoles)();
    if (snap.roles.size >= exports.MAX_STAFF_ROLES)
        throw new HTTPError_1.HTTPError(`An instance can have at most ${exports.MAX_STAFF_ROLES} staff roles`, 400);
    const actor = (0, util_2.staffActor)(req);
    const level = (0, util_1.actorLevel)(actor, snap);
    const position = body.position ?? (level === util_1.OPERATOR_LEVEL ? Math.max(0, ...[...snap.roles.values()].map((role) => role.position)) + 1 : level - 1);
    if (position < 1)
        throw new HTTPError_1.HTTPError("There is no room below your own role for a new one", 400);
    (0, util_2.assertBelowActor)(actor, position, snap);
    const rights = (0, util_2.parseRoleRights)(body.rights);
    (0, util_2.assertCanGrantRights)(req.rights.bitfield, rights);
    const role = await database_1.StaffRole.create({
        id: util_1.Snowflake.generate(),
        name,
        color: body.color ?? null,
        rights: rights.toString(),
        position,
        show_badge: body.show_badge ?? false,
    }).save();
    await refreshStaffRoles();
    res.locals.staffAudited = true;
    await (0, util_2.recordStaffAction)({
        actor_id: req.user_id,
        action: "staff_role.create",
        area: "staff",
        action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_CREATE,
        target_id: String(role.id),
        options: { role_name: role.name },
        changes: [
            { key: "name", new_value: role.name },
            { key: "rights", new_value: role.rights },
            { key: "position", new_value: role.position },
            { key: "show_badge", new_value: role.show_badge },
        ],
    });
    res.status(201).json((0, exports.serializeStaffRole)(role));
});
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    requestBody: "AdminStaffRolePositionsSchema",
    description: "Reorder staff roles. Every role you move has to stay below your own highest role.",
}), async (req, res) => {
    const body = req.body;
    if (!body.length)
        throw new HTTPError_1.HTTPError("Send at least one role", 400);
    const ids = [...new Set(body.map((entry) => entry.id))];
    if (ids.length !== body.length)
        throw new HTTPError_1.HTTPError("Each role can appear once", 400);
    const roles = await database_1.StaffRole.find({ where: { id: (0, typeorm_1.In)(ids) } });
    if (roles.length !== ids.length)
        throw new HTTPError_1.HTTPError("Unknown staff role", 404);
    const snap = await (0, util_1.loadStaffRoles)(true);
    const actor = (0, util_2.staffActor)(req);
    const changed = body.filter((entry) => Number(roles.find((role) => String(role.id) === entry.id).position) !== entry.position);
    for (const entry of changed) {
        const role = roles.find((item) => String(item.id) === entry.id);
        (0, util_2.assertBelowActor)(actor, Number(role.position), snap);
        (0, util_2.assertBelowActor)(actor, entry.position, snap);
    }
    for (const entry of changed)
        await database_1.StaffRole.update({ id: entry.id }, { position: entry.position });
    await refreshStaffRoles();
    res.locals.staffAudited = true;
    for (const entry of changed) {
        const role = roles.find((item) => String(item.id) === entry.id);
        await (0, util_2.recordStaffAction)({
            actor_id: req.user_id,
            action: "staff_role.update",
            area: "staff",
            action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_UPDATE,
            target_id: entry.id,
            options: { role_name: role.name },
            changes: [{ key: "position", old_value: Number(role.position), new_value: entry.position }],
        });
    }
    res.json({ roles: await listStaffRoles() });
});
exports.default = router;
//# sourceMappingURL=index.js.map