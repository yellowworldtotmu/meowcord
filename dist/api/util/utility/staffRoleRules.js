"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.staffActor = exports.ASSIGNABLE_RIGHTS = void 0;
exports.parseRoleRights = parseRoleRights;
exports.assertCanGrantRights = assertCanGrantRights;
exports.assertBelowActor = assertBelowActor;
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
exports.ASSIGNABLE_RIGHTS = Object.entries(util_1.Rights.FLAGS)
    .filter(([name]) => name !== "OPERATOR" && !name.startsWith("UNUSED_"))
    .reduce((total, [, bit]) => total | bit, 0n);
const staffActor = (req) => ({ id: req.user_id, rights: req.rights.bitfield });
exports.staffActor = staffActor;
function parseRoleRights(value) {
    if (value === undefined)
        return 0n;
    if (!/^\d{1,20}$/.test(value))
        throw new HTTPError_1.HTTPError("rights must be a decimal bitfield string", 400);
    const rights = BigInt(value);
    if (rights & util_1.Rights.FLAGS.OPERATOR)
        throw new HTTPError_1.HTTPError("A staff role can't include OPERATOR", 400);
    if (rights & ~exports.ASSIGNABLE_RIGHTS)
        throw new HTTPError_1.HTTPError("rights contains unknown bits", 400);
    return rights;
}
function assertCanGrantRights(actorRights, next, previous = 0n) {
    if (actorRights & util_1.Rights.FLAGS.OPERATOR)
        return;
    const added = next & ~previous;
    const missing = added & ~actorRights;
    if (!missing)
        return;
    const names = Object.entries(util_1.Rights.FLAGS)
        .filter(([, bit]) => missing & bit)
        .map(([name]) => name);
    throw new HTTPError_1.HTTPError(`You can't grant rights you don't have: ${names.join(", ")}`, 403);
}
function assertBelowActor(actor, position, snap = (0, util_1.staffRoleSnapshot)()) {
    const level = (0, util_1.actorLevel)(actor, snap);
    if (level === util_1.OPERATOR_LEVEL || position < level)
        return;
    throw new HTTPError_1.HTTPError("You can only manage staff roles below your own highest role", 403);
}
//# sourceMappingURL=staffRoleRules.js.map