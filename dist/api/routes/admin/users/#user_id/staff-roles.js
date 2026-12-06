"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const index_1 = require("../../staff/roles/index");
const router = (0, express_1.Router)({ mergeParams: true });
const describe = (user_id, snap) => (0, util_1.rolesOf)(user_id, snap).map((role) => ({ id: role.id, name: role.name, color: role.color, position: role.position, show_badge: role.show_badge }));
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "The staff roles a user holds, highest first",
}), async (req, res) => {
    const user = await (0, util_2.assertCanViewUser)(req, req.params.user_id);
    res.json({ roles: describe(String(user.id), await (0, util_1.loadStaffRoles)()) });
});
router.put("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    requestBody: "AdminUserStaffRolesSchema",
    description: "Set the staff roles a user holds. You can't change your own roles or the roles of staff at or above your own role, and every role you add or remove has to be below your own highest role.",
}), async (req, res) => {
    const { role_ids } = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: { id: true, rights: true, bot: true, deleted: true, federated_instance: true },
    });
    const snap = await (0, util_1.loadStaffRoles)(true);
    const actor = (0, util_2.staffActor)(req);
    const wanted = [...new Set(role_ids.map(String))];
    const unknown = wanted.filter((id) => !snap.roles.has(id));
    if (unknown.length)
        throw new HTTPError_1.HTTPError(`Unknown staff role: ${unknown.join(", ")}`, 400);
    const current = (0, util_1.rolesOf)(String(user.id), snap).map((role) => role.id);
    const added = wanted.filter((id) => !current.includes(id));
    const removed = current.filter((id) => !wanted.includes(id));
    if (!added.length && !removed.length)
        return res.json({ roles: describe(String(user.id), snap) });
    if (added.length && (user.bot || user.deleted || user.federated_instance))
        throw new HTTPError_1.HTTPError("Only active local human accounts can hold staff roles", 400);
    if (String(user.id) === req.user_id && !req.rights.has("OPERATOR"))
        throw new HTTPError_1.HTTPError("You can't change your own staff roles", 403);
    if (!(0, util_2.canActOn)(actor, user, snap))
        throw new HTTPError_1.HTTPError("You can't change the roles of staff at or above your own role", 403);
    for (const id of [...added, ...removed])
        (0, util_2.assertBelowActor)(actor, snap.roles.get(id).position, snap);
    for (const role_id of added)
        await database_1.StaffRoleMember.insert({ user_id: String(user.id), role_id, assigned_by: req.user_id, assigned_at: new Date() });
    for (const role_id of removed)
        await database_1.StaffRoleMember.delete({ user_id: String(user.id), role_id });
    const next = await (0, index_1.refreshStaffRoles)();
    res.locals.staffAudited = true;
    for (const role_id of added)
        await (0, util_2.recordStaffAction)({
            actor_id: req.user_id,
            action: "staff_role.assign",
            area: "staff",
            action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_ASSIGN,
            target_id: String(user.id),
            options: { id: role_id, role_name: snap.roles.get(role_id).name },
        });
    for (const role_id of removed)
        await (0, util_2.recordStaffAction)({
            actor_id: req.user_id,
            action: "staff_role.remove",
            area: "staff",
            action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_REMOVE,
            target_id: String(user.id),
            options: { id: role_id, role_name: snap.roles.get(role_id).name },
        });
    res.json({ roles: describe(String(user.id), next) });
});
exports.default = router;
//# sourceMappingURL=staff-roles.js.map