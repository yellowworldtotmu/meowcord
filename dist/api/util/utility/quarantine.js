"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quarantineUntil = quarantineUntil;
exports.enforceQuarantine = enforceQuarantine;
exports.enforceQuarantineDm = enforceQuarantineDm;
exports.clearQuarantine = clearQuarantine;
exports.quarantinedAccounts = quarantinedAccounts;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Quarantine_1 = require("@spacebar/util/util/Quarantine");
const RestrictionError_1 = require("@spacebar/util/util/RestrictionError");
const instanceAutomod_1 = require("./instanceAutomod");
const scamGuard_1 = require("./scamGuard");
const spamGuard_1 = require("./spamGuard");
const automodPolicy_1 = require("./automodPolicy");
const clearKey = (user_id) => `quarantine-clear:${user_id}`;
const dmKey = (user_id) => `quarantine-dms:${user_id}`;
const CACHE_MS = 60_000;
const clearedCache = new Map();
async function isCleared(user_id) {
    const cached = clearedCache.get(user_id);
    if (cached && Date.now() - cached.checked < CACHE_MS)
        return cached.cleared;
    const row = await database_1.RateLimit.findOne({ where: { id: clearKey(user_id) }, select: { id: true, expires_at: true } });
    const cleared = !!row && new Date(row.expires_at).getTime() > Date.now();
    clearedCache.set(user_id, { cleared, checked: Date.now() });
    if (clearedCache.size > 10_000)
        clearedCache.delete(clearedCache.keys().next().value);
    return cleared;
}
async function quarantineUntil(subject, guild_id) {
    if (subject.federated || subject.system || subject.rights?.has("BYPASS_RATE_LIMITS"))
        return null;
    const endsAt = (0, Quarantine_1.quarantineEndsAt)(util_1.Snowflake.deconstruct(subject.user_id).timestamp, util_1.Config.get().automod.quarantine);
    if (!endsAt || (await isCleared(subject.user_id)))
        return null;
    const account = await database_1.User.findOne({
        where: { id: subject.user_id },
        select: { id: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true },
    });
    if (await (0, automodPolicy_1.exemptionFrom)("quarantine", account ?? { id: subject.user_id, bot: subject.bot }, guild_id))
        return null;
    return endsAt;
}
async function refuse(subject, reason, endsAt, status, code, where) {
    const config = util_1.Config.get().automod.quarantine;
    const message = (0, Quarantine_1.quarantineMessage)(reason, config, endsAt);
    const dryRun = (0, automodPolicy_1.rulePolicy)("quarantine").dryRun;
    if ((0, spamGuard_1.logRestrictionOnce)(`quarantine:${subject.user_id}:${reason}`))
        await (0, instanceAutomod_1.recordAutomodAction)({
            user_id: subject.user_id,
            rule: "quarantine",
            term: `new account tried to ${reason === "dms" ? "open more DMs" : `send ${reason}`}`,
            source: reason === "dms" ? "direct_message" : "message",
            action: dryRun ? "log" : "block",
            would_action: dryRun ? "block" : null,
            guild_id: where.guild_id ?? null,
            channel_id: where.channel_id ?? null,
        }).catch(() => undefined);
    if (dryRun)
        return null;
    return (0, RestrictionError_1.restrictionError)(status, { code, message, restriction: "NEW_ACCOUNT_RESTRICTED", reason, ends_at: new Date(endsAt).toISOString() });
}
async function enforceQuarantine(subject, message) {
    const endsAt = await quarantineUntil(subject, message.guild_id);
    if (!endsAt)
        return;
    const reason = (0, Quarantine_1.quarantineViolation)({ ...message, ownHosts: (0, scamGuard_1.ownHosts)() }, util_1.Config.get().automod.quarantine);
    const refusal = reason ? await refuse(subject, reason, endsAt, 400, 200000, message) : null;
    if (refusal)
        throw refusal;
}
async function enforceQuarantineDm(subject) {
    const endsAt = await quarantineUntil(subject);
    if (!endsAt)
        return;
    const { maxDms } = util_1.Config.get().automod.quarantine;
    if (maxDms > 0) {
        const row = await database_1.RateLimit.hit(dmKey(subject.user_id), subject.user_id, maxDms + 1, Math.max(1, Math.ceil((endsAt - Date.now()) / 1000)));
        if (row.hits <= maxDms)
            return;
    }
    const refusal = await refuse(subject, "dms", endsAt, 429, 40003, {});
    if (refusal)
        throw refusal;
}
async function clearQuarantine(user_id) {
    const { hours } = util_1.Config.get().automod.quarantine;
    const created = util_1.Snowflake.deconstruct(user_id).timestamp;
    const until = Math.max(created + Math.max(1, hours) * 60 * 60 * 1000, Date.now() + 60_000);
    await database_1.RateLimit.delete({ id: clearKey(user_id) });
    await database_1.RateLimit.hit(clearKey(user_id), user_id, 1, Math.ceil((until - Date.now()) / 1000));
    clearedCache.set(user_id, { cleared: true, checked: Date.now() });
}
async function quarantinedAccounts(limit = 100) {
    const config = util_1.Config.get().automod.quarantine;
    if (!config.enabled || config.hours <= 0)
        return [];
    const since = new Date(Date.now() - config.hours * 60 * 60 * 1000);
    const snap = await (0, util_1.loadStaffRoles)();
    const users = await database_1.User.find({
        where: { created_at: (0, typeorm_1.MoreThan)(since), federated_instance: (0, typeorm_1.IsNull)(), bot: false, deleted: false },
        select: { id: true, username: true, global_name: true, avatar: true, discriminator: true, created_at: true, rights: true, system: true },
        order: { created_at: "DESC" },
        take: Math.min(Math.max(limit, 1), 500),
    });
    const ids = users.map((user) => user.id);
    const clears = ids.length ? await database_1.RateLimit.find({ where: { id: (0, typeorm_1.In)(ids.map(clearKey)), expires_at: (0, typeorm_1.MoreThan)(new Date()) }, select: { id: true } }) : [];
    const cleared = new Set(clears.map((row) => row.id.slice("quarantine-clear:".length)));
    return users
        .filter((user) => !user.system && !(0, util_1.effectiveRightsSync)(user.id, user.rights, snap).has("BYPASS_RATE_LIMITS") && !cleared.has(user.id))
        .filter((user) => !(0, automodPolicy_1.rulePolicy)("quarantine").exemptUserIds.includes(user.id))
        .map((user) => ({
        id: user.id,
        username: user.username,
        global_name: user.global_name ?? null,
        avatar: user.avatar ?? null,
        discriminator: user.discriminator,
        created_at: user.created_at,
        ends_at: new Date(new Date(user.created_at).getTime() + config.hours * 60 * 60 * 1000),
    }));
}
//# sourceMappingURL=quarantine.js.map