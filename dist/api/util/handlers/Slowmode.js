"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requiresMessageSlowmode = requiresMessageSlowmode;
exports.messageSlowmodeCooldown = messageSlowmodeCooldown;
exports.assertMessageSlowmode = assertMessageSlowmode;
exports.persistWithMessageSlowmode = persistWithMessageSlowmode;
const Sql_1 = require("@spacebar/database/Sql");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const SLOWMODE_RETENTION_SECONDS = 21600;
function requiresMessageSlowmode(channel, permission) {
    if (!channel.guild_id || !channel.rate_limit_per_user)
        return false;
    if (!util_1.Config.get().limits.channel.allowSlowmodeBypass)
        return true;
    return !permission.has("MANAGE_MESSAGES") && !permission.has("MANAGE_CHANNELS") && !permission.has("BYPASS_SLOWMODE");
}
async function messageSlowmodeCooldown(channel, user_id, permission, manager) {
    if (!requiresMessageSlowmode(channel, permission))
        return 0;
    const cooldown = await (manager?.getRepository(database_1.RateLimit) ?? database_1.RateLimit.getRepository()).findOneBy({ id: `message-slowmode:${channel.id}:${user_id}` });
    const last = await (manager?.getRepository(database_1.Message) ?? database_1.Message.getRepository()).findOne({
        where: { channel_id: channel.id, author_id: user_id, webhook_id: (0, typeorm_1.IsNull)() },
        select: { timestamp: true },
        order: { timestamp: "DESC" },
    });
    const lastSuccess = Math.max(cooldown ? cooldown.expires_at.getTime() - cooldown.hits * 1000 : 0, last?.timestamp.getTime() ?? 0);
    const remaining = lastSuccess ? lastSuccess + channel.rate_limit_per_user * 1000 - Date.now() : 0;
    return Math.max(0, remaining);
}
async function assertMessageSlowmode(channel, user_id, permission, manager) {
    const remaining = await messageSlowmodeCooldown(channel, user_id, permission, manager);
    if (remaining > 0)
        throw Object.assign(new util_1.ApiError("You are being rate limited.", 20016, 429), {
            retry_after: remaining / 1000,
        });
}
async function persistWithMessageSlowmode(channel, user_id, permission, persist, duplicate) {
    const slowmode = requiresMessageSlowmode(channel, permission);
    if (!slowmode && !duplicate)
        return persist();
    return database_1.Message.getRepository().manager.transaction(async (manager) => {
        if (duplicate) {
            await (0, Sql_1.lockTransaction)(manager, duplicate.key);
            const existing = await duplicate.find(manager);
            if (existing !== null)
                return existing;
        }
        if (!slowmode)
            return persist(manager);
        await (0, Sql_1.lockTransaction)(manager, `message-slowmode:${channel.id}:${user_id}`);
        await assertMessageSlowmode(channel, user_id, permission, manager);
        const result = await persist(manager);
        await manager.upsert(database_1.RateLimit, {
            id: `message-slowmode:${channel.id}:${user_id}`,
            executor_id: user_id,
            hits: SLOWMODE_RETENTION_SECONDS,
            blocked: true,
            expires_at: new Date(Date.now() + SLOWMODE_RETENTION_SECONDS * 1000),
        }, ["id"]);
        return result;
    });
}
//# sourceMappingURL=Slowmode.js.map