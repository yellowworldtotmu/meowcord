"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertCanViewUser = exports.assertCanActOnUser = exports.canAssignRole = exports.isProtectedStaffTarget = exports.canActOn = void 0;
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const canActOn = (actor, target, snap = (0, util_1.staffRoleSnapshot)()) => {
    if (actor.id === target.id)
        return true;
    const level = (0, util_1.actorLevel)(actor, snap);
    return level === util_1.OPERATOR_LEVEL || level > (0, util_1.staffLevel)(target, snap);
};
exports.canActOn = canActOn;
const isProtectedStaffTarget = (actor, target, snap) => !(0, exports.canActOn)(actor, target, snap);
exports.isProtectedStaffTarget = isProtectedStaffTarget;
const canAssignRole = (actor, rolePosition, snap = (0, util_1.staffRoleSnapshot)()) => {
    const level = (0, util_1.actorLevel)(actor, snap);
    return level === util_1.OPERATOR_LEVEL || rolePosition < level;
};
exports.canAssignRole = canAssignRole;
async function assertAbove(req, user_id, message) {
    const [target, snap] = await Promise.all([database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, rights: true } }), (0, util_1.loadStaffRoles)()]);
    if (!(0, exports.canActOn)({ id: req.user_id, rights: req.rights.bitfield }, target, snap))
        throw new HTTPError_1.HTTPError(message, 403);
    return target;
}
const assertCanActOnUser = (req, user_id) => assertAbove(req, user_id, "You can't act on staff at or above your own role");
exports.assertCanActOnUser = assertCanActOnUser;
const assertCanViewUser = (req, user_id) => assertAbove(req, user_id, "You can't view staff at or above your own role");
exports.assertCanViewUser = assertCanViewUser;
//# sourceMappingURL=adminTargets.js.map