"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.staffBadgeRole = exports.isStaffAccount = exports.hasRawStaffRights = exports.effectiveRightsSync = exports.roleRightsOf = exports.rolesOf = exports.staffRoleSnapshot = exports.STAFF_RIGHTS = exports.NON_STAFF_LEVEL = exports.UNRANKED_STAFF_LEVEL = exports.OPERATOR_LEVEL = exports.STAFF_ROLES_CACHE_MS = void 0;
exports.setStaffRoleSnapshot = setStaffRoleSnapshot;
exports.invalidateStaffRoles = invalidateStaffRoles;
exports.loadStaffRoles = loadStaffRoles;
exports.effectiveRights = effectiveRights;
exports.staffLevel = staffLevel;
exports.actorLevel = actorLevel;
const StaffRole_1 = require("../../database/entities/StaffRole");
const Rights_1 = require("./Rights");
exports.STAFF_ROLES_CACHE_MS = 10_000;
exports.OPERATOR_LEVEL = Number.POSITIVE_INFINITY;
exports.UNRANKED_STAFF_LEVEL = Number.MAX_SAFE_INTEGER;
exports.NON_STAFF_LEVEL = -1;
exports.STAFF_RIGHTS = [
    "OPERATOR",
    "MANAGE_USERS",
    "MANAGE_GUILDS",
    "MANAGE_MESSAGES",
    "BYPASS_RATE_LIMITS",
    "SEND_BACKDATED_EVENTS",
    "CREATE_REGISTRATION_TOKENS",
    "VIEW_USERS",
    "MODERATE_USERS",
    "VIEW_MODERATION",
    "SUPPORT_USERS",
    "MANAGE_STAFF",
    "VIEW_AUDIT_LOG",
];
let snapshot = { roles: new Map(), members: new Map() };
let loadedAt = 0;
let generation = 0;
let loading = null;
const staffRoleSnapshot = () => snapshot;
exports.staffRoleSnapshot = staffRoleSnapshot;
function setStaffRoleSnapshot(next) {
    snapshot = next;
    loadedAt = Date.now();
}
function invalidateStaffRoles() {
    generation++;
    loadedAt = 0;
}
async function loadStaffRoles(force = false) {
    if (!force && Date.now() - loadedAt < exports.STAFF_ROLES_CACHE_MS)
        return snapshot;
    if (loading)
        return loading;
    const started = generation;
    loading = (async () => {
        try {
            const [roles, members] = await Promise.all([StaffRole_1.StaffRole.find(), StaffRole_1.StaffRoleMember.find({ select: { user_id: true, role_id: true } })]);
            const next = { roles: new Map(), members: new Map() };
            for (const role of roles)
                next.roles.set(String(role.id), {
                    id: String(role.id),
                    name: role.name,
                    color: role.color ?? null,
                    rights: BigInt(role.rights ?? 0) & ~Rights_1.Rights.FLAGS.OPERATOR,
                    position: Number(role.position),
                    show_badge: Boolean(role.show_badge),
                });
            for (const member of members) {
                const user_id = String(member.user_id);
                const role_id = String(member.role_id);
                if (!next.roles.has(role_id))
                    continue;
                next.members.set(user_id, [...(next.members.get(user_id) ?? []), role_id]);
            }
            snapshot = next;
            loadedAt = started === generation ? Date.now() : 0;
        }
        catch (error) {
            console.error("[StaffRoles] failed to load staff roles", error);
            loadedAt = Date.now() - exports.STAFF_ROLES_CACHE_MS / 2;
        }
        return snapshot;
    })().finally(() => {
        loading = null;
    });
    return loading;
}
const rolesOf = (user_id, snap = snapshot) => (snap.members.get(String(user_id)) ?? [])
    .map((id) => snap.roles.get(id))
    .filter((role) => !!role)
    .sort((a, b) => b.position - a.position);
exports.rolesOf = rolesOf;
const roleRightsOf = (user_id, snap = snapshot) => (0, exports.rolesOf)(user_id, snap).reduce((total, role) => total | role.rights, 0n);
exports.roleRightsOf = roleRightsOf;
const effectiveRightsSync = (user_id, rights, snap = snapshot) => new Rights_1.Rights(BigInt(rights ?? 0) | (0, exports.roleRightsOf)(user_id, snap));
exports.effectiveRightsSync = effectiveRightsSync;
async function effectiveRights(user_id, rights) {
    return (0, exports.effectiveRightsSync)(user_id, rights, await loadStaffRoles());
}
const hasRawStaffRights = (rights) => {
    const raw = BigInt(rights ?? 0);
    return exports.STAFF_RIGHTS.some((right) => (raw & Rights_1.Rights.FLAGS[right]) !== 0n);
};
exports.hasRawStaffRights = hasRawStaffRights;
function staffLevel(user, snap = snapshot) {
    if ((BigInt(user.rights ?? 0) & Rights_1.Rights.FLAGS.OPERATOR) !== 0n)
        return exports.OPERATOR_LEVEL;
    if ((0, exports.hasRawStaffRights)(user.rights))
        return exports.UNRANKED_STAFF_LEVEL;
    const roles = (0, exports.rolesOf)(user.id, snap);
    return roles.length ? roles[0].position : exports.NON_STAFF_LEVEL;
}
function actorLevel(user, snap = snapshot) {
    if ((BigInt(user.rights ?? 0) & Rights_1.Rights.FLAGS.OPERATOR) !== 0n)
        return exports.OPERATOR_LEVEL;
    const roles = (0, exports.rolesOf)(user.id, snap);
    return roles.length ? roles[0].position : 0;
}
const isStaffAccount = (user, snap = snapshot) => staffLevel(user, snap) !== exports.NON_STAFF_LEVEL;
exports.isStaffAccount = isStaffAccount;
const staffBadgeRole = (user_id, snap = snapshot) => (0, exports.rolesOf)(user_id, snap).find((role) => role.show_badge) ?? null;
exports.staffBadgeRole = staffBadgeRole;
//# sourceMappingURL=StaffRoles.js.map