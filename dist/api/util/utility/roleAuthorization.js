"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRoleAuthority = getRoleAuthority;
exports.assertRolePosition = assertRolePosition;
exports.assertRoleEditable = assertRoleEditable;
exports.authorizeRolePermissions = authorizeRolePermissions;
exports.authorizeRolePositions = authorizeRolePositions;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
async function getRoleAuthority(actorId, guildId) {
    const permission = await (0, util_1.getPermission)(actorId, guildId);
    permission.hasThrow("MANAGE_ROLES");
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guildId },
        select: { id: true, owner_id: true },
    });
    if (guild.owner_id === actorId)
        return { guildId, owner: true, highest: Infinity, permissions: permission.bitfield };
    const member = await database_1.Member.findOneOrFail({
        where: { id: actorId, guild_id: guildId },
        relations: { roles: true },
    });
    return {
        guildId,
        owner: false,
        highest: Math.max(0, ...member.roles.filter((role) => role.guild_id === guildId && role.id !== guildId).map((role) => role.position)),
        permissions: permission.bitfield,
    };
}
function assertRolePosition(authority, position, creating = false) {
    if (!Number.isSafeInteger(position) || position < 1)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (!authority.owner && position >= authority.highest + (creating ? 1 : 0))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
}
function assertRoleEditable(authority, role, allowEveryone = false, allowManaged = false) {
    if (role.guild_id !== authority.guildId)
        throw util_1.DiscordApiErrors.UNKNOWN_ROLE;
    if ((role.managed && !allowManaged) || (role.id === authority.guildId && !allowEveryone))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (role.id !== authority.guildId && !authority.owner && role.position >= authority.highest)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
}
function authorizeRolePermissions(authority, requested, previous = "0") {
    if (!/^\d+$/.test(requested))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    const permissions = BigInt(requested);
    if (!authority.owner && (permissions & ~BigInt(previous) & ~authority.permissions) !== 0n)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    return permissions.toString();
}
async function authorizeRolePositions(actorId, guildId, updates) {
    const ids = new Set(updates.map((update) => update.id));
    if (ids.size !== updates.length)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    const authority = await getRoleAuthority(actorId, guildId);
    if (!updates.length)
        return;
    const roles = await database_1.Role.find({ where: [...ids].map((id) => ({ id, guild_id: guildId })) });
    const byId = new Map(roles.map((role) => [role.id, role]));
    for (const update of updates) {
        const role = byId.get(update.id);
        if (!role)
            throw util_1.DiscordApiErrors.UNKNOWN_ROLE;
        if (!Number.isSafeInteger(update.position))
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        if (update.position === role.position)
            continue;
        assertRoleEditable(authority, role, false, true);
        assertRolePosition(authority, update.position);
    }
}
//# sourceMappingURL=roleAuthorization.js.map