"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
const findRole = async (req) => {
    const role = await database_1.StaffRole.findOne({ where: { id: req.params.role_id } });
    if (!role)
        throw new HTTPError_1.HTTPError("Unknown staff role", 404);
    return role;
};
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    requestBody: "AdminStaffRoleModifySchema",
    description: "Edit a staff role below your own highest role. Added rights have to be rights you hold.",
}), async (req, res) => {
    const body = req.body;
    const role = await findRole(req);
    const snap = await (0, util_1.loadStaffRoles)(true);
    const actor = (0, util_2.staffActor)(req);
    (0, util_2.assertBelowActor)(actor, Number(role.position), snap);
    const before = (0, index_1.serializeStaffRole)(role);
    if (body.name !== undefined) {
        const name = body.name.trim();
        if (!name)
            throw new HTTPError_1.HTTPError("Give the role a name", 400);
        role.name = name;
    }
    if (body.color !== undefined)
        role.color = body.color;
    if (body.position !== undefined) {
        (0, util_2.assertBelowActor)(actor, body.position, snap);
        role.position = body.position;
    }
    if (body.rights !== undefined) {
        const rights = (0, util_2.parseRoleRights)(body.rights);
        (0, util_2.assertCanGrantRights)(req.rights.bitfield, rights, BigInt(role.rights ?? 0));
        role.rights = rights.toString();
    }
    if (body.show_badge !== undefined)
        role.show_badge = body.show_badge;
    await database_1.StaffRole.update({ id: role.id }, { name: role.name, color: role.color ?? null, position: role.position, rights: role.rights, show_badge: role.show_badge });
    await (0, index_1.refreshStaffRoles)();
    const after = (0, index_1.serializeStaffRole)(role);
    const changes = ["name", "color", "position", "rights", "show_badge"]
        .filter((key) => before[key] !== after[key])
        .map((key) => ({ key, old_value: before[key], new_value: after[key] }));
    res.locals.staffAudited = true;
    if (changes.length)
        await (0, util_2.recordStaffAction)({
            actor_id: req.user_id,
            action: "staff_role.update",
            area: "staff",
            action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_UPDATE,
            target_id: String(role.id),
            options: { role_name: role.name },
            changes,
        });
    res.json(after);
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_STAFF",
    spacebarOnly: true,
    description: "Delete a staff role below your own highest role. Its members lose the role and its rights.",
}), async (req, res) => {
    const role = await findRole(req);
    (0, util_2.assertBelowActor)((0, util_2.staffActor)(req), Number(role.position), await (0, util_1.loadStaffRoles)(true));
    const members = await database_1.StaffRoleMember.count({ where: { role_id: String(role.id) } });
    await database_1.StaffRoleMember.delete({ role_id: String(role.id) });
    await database_1.StaffRole.delete({ id: role.id });
    await (0, index_1.refreshStaffRoles)();
    res.locals.staffAudited = true;
    await (0, util_2.recordStaffAction)({
        actor_id: req.user_id,
        action: "staff_role.delete",
        area: "staff",
        action_type: schemas_1.AuditLogEvents.ADMIN_STAFF_ROLE_DELETE,
        target_id: String(role.id),
        options: { role_name: role.name, count: String(members) },
        changes: [
            { key: "name", old_value: role.name },
            { key: "rights", old_value: String(role.rights) },
        ],
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map