"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADMIN_USER_CUSTOMIZATION_ACTION = void 0;
exports.adminCustomizationTarget = adminCustomizationTarget;
exports.recordAdminCustomization = recordAdminCustomization;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const adminTargets_1 = require("../utility/adminTargets");
const HTTPError_1 = require("lambert-server/HTTPError");
const schemas_1 = require("@spacebar/schemas");
const federatedAdmin_1 = require("../utility/federatedAdmin");
exports.ADMIN_USER_CUSTOMIZATION_ACTION = schemas_1.AuditLogEvents.ADMIN_USER_CUSTOMIZATION;
async function adminCustomizationTarget(req, editing) {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: { id: true, rights: true, bot: true, federated_instance: true },
    });
    if (!(0, adminTargets_1.canActOn)({ id: req.user_id, rights: req.rights.bitfield }, user, await (0, util_1.loadStaffRoles)()))
        throw new HTTPError_1.HTTPError(req.method === "GET" ? "You can't view staff at or above your own role" : "You can't edit staff at or above your own role", 403);
    if (editing)
        (0, federatedAdmin_1.assertShadowUserEditable)(user, [editing]);
    return user;
}
async function recordAdminCustomization(req, target_id, section, fields, manager) {
    const reason = req.headers["x-audit-log-reason"];
    if (req.res?.locals)
        req.res.locals.staffAudited = true;
    const entry = database_1.AuditLog.create({
        user_id: req.user_id,
        target_id,
        action_type: exports.ADMIN_USER_CUSTOMIZATION_ACTION,
        options: { type: section, action: "user.customization", area: "users" },
        changes: database_1.AuditLog.diff({}, { fields }, ["fields"]),
        reason: typeof reason === "string" ? reason.slice(0, 512) : undefined,
    });
    return manager ? manager.save(entry) : entry.save();
}
//# sourceMappingURL=AdminUserCustomization.js.map