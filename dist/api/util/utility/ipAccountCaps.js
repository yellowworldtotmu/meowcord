"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isIpCapExempt = isIpCapExempt;
exports.accountsRegisteredFrom = accountsRegisteredFrom;
exports.accountsSignedInFrom = accountsSignedInFrom;
exports.assertRegistrationIpCap = assertRegistrationIpCap;
exports.assertLoginIpCap = assertLoginIpCap;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const IpGroups_1 = require("@spacebar/util/util/IpGroups");
const accountIps_1 = require("./accountIps");
const instanceAutomod_1 = require("./instanceAutomod");
const spamGuard_1 = require("./spamGuard");
const automodPolicy_1 = require("./automodPolicy");
const DAY = 24 * 60 * 60 * 1000;
const CANDIDATE_LIMIT = 5000;
let allowCache = null;
function isIpCapExempt(ip) {
    if (typeof ip === "string" && ((0, util_1.isPrivateAddress)(ip) || (0, util_1.isCloudflareAddress)(ip)))
        return true;
    const list = util_1.Config.get().automod.ipAllowList ?? [];
    const source = list.join("\n");
    if (allowCache?.source !== source)
        allowCache = { source, matches: (0, IpGroups_1.ipRangeMatcher)(list) };
    return allowCache.matches(ip);
}
const ipWhere = (group) => (group.family === 4 ? (0, typeorm_1.In)((0, accountIps_1.ipVariants)(group.ip)) : (0, typeorm_1.Like)(group.pattern));
const inGroup = (group, value) => (0, IpGroups_1.ipGroup)(value)?.key === group.key;
async function accountsRegisteredFrom(group) {
    const users = await database_1.User.find({
        where: { registration_ip: ipWhere(group), deleted: false, disabled: false },
        select: { id: true, rights: true, registration_ip: true },
        take: CANDIDATE_LIMIT,
    });
    const snap = await (0, util_1.loadStaffRoles)();
    return users.filter((user) => inGroup(group, user.registration_ip) && !(0, util_1.isStaffAccount)(user, snap)).map((user) => user.id);
}
async function accountsSignedInFrom(group, activeDays) {
    const since = new Date(Date.now() - Math.max(1, activeDays) * DAY);
    const sessions = await database_1.Session.find({
        where: [
            { last_seen_ip: ipWhere(group), last_seen: (0, typeorm_1.MoreThan)(since) },
            { last_seen_ip: ipWhere(group), created_at: (0, typeorm_1.MoreThan)(since) },
        ],
        select: { session_id: true, user_id: true, last_seen_ip: true },
        take: CANDIDATE_LIMIT,
    });
    const ids = [...new Set(sessions.filter((session) => inGroup(group, session.last_seen_ip)).map((session) => session.user_id))];
    if (!ids.length)
        return [];
    const users = await database_1.User.find({ where: { id: (0, typeorm_1.In)(ids), deleted: false, disabled: false }, select: { id: true, rights: true } });
    const snap = await (0, util_1.loadStaffRoles)();
    return users.filter((user) => !(0, util_1.isStaffAccount)(user, snap)).map((user) => user.id);
}
async function logRefusal(kind, group, count, max, user) {
    const dryRun = (0, automodPolicy_1.rulePolicy)("ipAccountLimit").dryRun;
    if (!(0, spamGuard_1.logRestrictionOnce)(`ip-cap:${kind}:${group.key}:${user?.id ?? user?.username ?? ""}`, 10 * 60 * 1000))
        return dryRun;
    await (0, instanceAutomod_1.recordAutomodAction)({
        user_id: user?.id ?? null,
        username: user?.username?.slice(0, 64) ?? null,
        rule: "ip_account_limit",
        term: `${count} account${count === 1 ? "" : "s"} on ${group.key}, limit ${max}`,
        source: kind,
        action: dryRun ? "log" : "block",
        would_action: dryRun ? "block" : null,
    }).catch(() => undefined);
    return dryRun;
}
async function assertRegistrationIpCap(ip, username) {
    const max = util_1.Config.get().automod.registration.maxAccountsPerIp;
    if (!max || max < 1 || !(0, automodPolicy_1.rulePolicy)("ipAccountLimit").enabled)
        return;
    const group = (0, IpGroups_1.ipGroup)(ip);
    if (!group || isIpCapExempt(group.ip))
        return;
    const accounts = await accountsRegisteredFrom(group);
    if (accounts.length < max)
        return;
    if (await logRefusal("registration", group, accounts.length, max, { username }))
        return;
    const message = `This network already has ${max === 1 ? "an account" : `${max} accounts`} on this instance, which is the limit. Ask a moderator if you need another one.`;
    throw (0, util_1.FieldErrors)({ username: { code: "TOO_MANY_ACCOUNTS_ON_IP", message }, email: { code: "TOO_MANY_ACCOUNTS_ON_IP", message } });
}
async function assertLoginIpCap(ip, user) {
    const { maxAccountsPerIp: max, sessionActiveDays } = util_1.Config.get().automod.login;
    if (!max || max < 1 || !(0, automodPolicy_1.rulePolicy)("ipAccountLimit").enabled || (0, util_1.isStaffAccount)({ id: user.id, rights: user.rights }, await (0, util_1.loadStaffRoles)()))
        return;
    if (await (0, automodPolicy_1.exemptionFrom)("ipAccountLimit", { id: user.id, rights: user.rights ?? null }))
        return;
    const group = (0, IpGroups_1.ipGroup)(ip);
    if (!group || isIpCapExempt(group.ip))
        return;
    const others = (await accountsSignedInFrom(group, sessionActiveDays)).filter((id) => id !== user.id);
    if (others.length < max)
        return;
    if (await logRefusal("login", group, others.length, max, user))
        return;
    const message = `${max === 1 ? "Another account is" : `${max} other accounts are`} already signed in from this network, which is the limit on this instance. Sign out of one of them first.`;
    throw (0, util_1.FieldErrors)({ login: { code: "TOO_MANY_ACCOUNTS_ON_IP", message }, password: { code: "TOO_MANY_ACCOUNTS_ON_IP", message } });
}
//# sourceMappingURL=ipAccountCaps.js.map