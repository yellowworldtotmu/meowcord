"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeMemberRoleChanges = authorizeMemberRoleChanges;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
async function authorizeMemberRoleChanges(actorId, guildId, previousIds, requestedIds) {
    const requested = new Set(requestedIds.filter((id) => id !== guildId));
    const previous = new Set(previousIds.filter((id) => id !== guildId));
    const relevant = new Set([...requested, ...previous, guildId]);
    const roles = await database_1.Role.find({ where: [...relevant].map((id) => ({ id, guild_id: guildId })) });
    const byId = new Map(roles.map((role) => [role.id, role]));
    if ([...relevant].some((id) => !byId.has(id)))
        throw util_1.DiscordApiErrors.UNKNOWN_ROLE;
    const changed = roles.filter((role) => role.id !== guildId && requested.has(role.id) !== previous.has(role.id));
    if (changed.some((role) => role.managed))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (changed.length) {
        const guild = await database_1.Guild.findOneOrFail({
            where: { id: guildId },
            select: { id: true, owner_id: true },
        });
        if (guild.owner_id !== actorId) {
            const actor = await database_1.Member.findOneOrFail({
                where: { id: actorId, guild_id: guildId },
                relations: { roles: true },
            });
            const highest = Math.max(0, ...actor.roles.filter((role) => role.id !== guildId && role.guild_id === guildId).map((role) => role.position));
            if (changed.some((role) => role.position >= highest))
                throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        }
    }
    return [...requested, guildId].map((id) => byId.get(id));
}
//# sourceMappingURL=memberRoleAuthorization.js.map