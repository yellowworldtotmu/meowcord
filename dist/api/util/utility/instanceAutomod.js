"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearFailedLogins = exports.isSuspended = exports.NAME_SOURCES = void 0;
exports.instanceAutomodMatch = instanceAutomodMatch;
exports.recordAutomodAction = recordAutomodAction;
exports.revokeUserSessions = revokeUserSessions;
exports.deleteAllUserMessages = deleteAllUserMessages;
exports.applyAutomodMatch = applyAutomodMatch;
exports.enforceMessageAutomod = enforceMessageAutomod;
exports.enforceNameAutomod = enforceNameAutomod;
exports.automodVerifiedReport = automodVerifiedReport;
exports.reverseAutomodAction = reverseAutomodAction;
exports.assertLoginNotLocked = assertLoginNotLocked;
exports.recordFailedLogin = recordFailedLogin;
exports.assertRegistrationAllowedForIp = assertRegistrationAllowedForIp;
exports.recordRegistrationForIp = recordRegistrationForIp;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const SlurMatcher_1 = require("@spacebar/util/util/SlurMatcher");
const safetyNotices_1 = require("./safetyNotices");
const automodPolicy_1 = require("./automodPolicy");
const systemAccounts_1 = require("./systemAccounts");
const RateLimit_1 = require("../../middlewares/RateLimit");
const accountIps_1 = require("./accountIps");
const DAY = 24 * 60 * 60 * 1000;
const WIPE_BATCH = 500;
exports.NAME_SOURCES = ["thread_name", "channel_name", "guild_name", "username", "global_name", "nick", "registration"];
function instanceAutomodMatch(text, names = false) {
    const { automod } = util_1.Config.get();
    return (0, SlurMatcher_1.matchAutomod)(text, {
        slurs: automod.slurs.enabled,
        softA: automod.slurs.includeSoftA,
        wordLists: (0, automodPolicy_1.rulePolicy)("wordLists").enabled ? automod.wordLists : [],
        allowList: automod.allowList,
        names,
    });
}
const ruleOf = (match) => match.rule;
async function recordAutomodAction(entry) {
    const username = entry.username ?? (entry.user_id ? (await database_1.User.findOne({ where: { id: entry.user_id }, select: { id: true, username: true } }))?.username : null);
    return database_1.AutomodAction.create({
        user_id: entry.user_id ?? null,
        username: username ?? null,
        rule: entry.rule,
        list_id: entry.match?.list?.id ?? null,
        list_name: entry.match?.list?.name ?? null,
        term: entry.term ?? entry.match?.term ?? null,
        matched: entry.match?.matched?.slice(0, 200) ?? null,
        source: entry.source,
        action: entry.action,
        excerpt: entry.text ? (0, SlurMatcher_1.redactExcerpt)(entry.text, entry.match?.matched) : "",
        guild_id: entry.guild_id ?? null,
        channel_id: entry.channel_id ?? null,
        message_id: entry.message_id ?? null,
        report_id: entry.report_id ?? null,
        suspended_until: entry.suspended_until ?? null,
        violation_id: entry.violation_id ?? null,
        incident_id: entry.incident_id ?? null,
        deleted_messages: entry.deleted_messages ?? 0,
        would_action: entry.would_action ?? null,
    }).save();
}
(0, IdentityModeration_1.onIdentityNameBlocked)((block) => {
    const source = block.actor.source === "registration" ? "registration" : block.field;
    recordAutomodAction({
        user_id: block.actor.user_id,
        username: block.actor.username ?? (block.actor.source === "registration" ? block.value.slice(0, 64) : undefined),
        rule: block.rule,
        match: block.matched
            ? {
                rule: block.rule === "name_blocklist" ? "word" : block.rule,
                matched: block.matched,
                term: block.term ?? undefined,
                list: block.list ? { ...block.list, action: "name" } : undefined,
            }
            : null,
        term: block.term,
        source: ["username", "global_name", "nick", "registration"].includes(source) ? source : "username",
        action: "block",
        text: block.value,
        guild_id: block.actor.guild_id,
    }).catch((error) => console.error("[Automod] couldn't log a blocked name", error));
});
async function revokeUserSessions(user_id, origin) {
    const sessions = await database_1.Session.find({ where: { user_id }, select: { session_id: true } });
    await database_1.Session.delete({ user_id });
    await Promise.all(sessions.map((session) => (0, util_1.emitEvent)({ session_id: session.session_id, event: "SB_SESSION_REMOVE", origin })));
}
async function deleteAllUserMessages(user_id) {
    let deleted = 0;
    for (;;) {
        const messages = await database_1.Message.find({
            where: { author_id: user_id },
            select: { id: true, channel_id: true, guild_id: true },
            order: { id: "ASC" },
            take: WIPE_BATCH,
        });
        if (!messages.length)
            return deleted;
        await database_1.Message.delete(messages.map((message) => message.id));
        deleted += messages.length;
        for (const [channel_id, list] of Map.groupBy(messages, (message) => message.channel_id))
            await (0, util_1.emitEvent)({
                event: "MESSAGE_DELETE_BULK",
                channel_id,
                data: { ids: list.map((message) => message.id), channel_id, guild_id: list[0].guild_id ?? undefined },
            });
        if (messages.length < WIPE_BATCH)
            return deleted;
    }
}
const isSuspended = (user, now = new Date()) => !!user.suspended_until && new Date(user.suspended_until) > now;
exports.isSuspended = isSuspended;
const matchPlan = (match) => {
    const { slurs } = util_1.Config.get().automod;
    if (match.rule === "hard_r" || match.rule === "soft_a")
        return { action: slurs.action ?? "suspend", days: slurs.suspendDays, wipe: slurs.deleteAllMessages };
    const action = match.list?.action;
    return { action: !action || action === "name" ? "delete" : action, days: match.list?.suspendDays || slurs.suspendDays, wipe: false };
};
async function suspendForMatch(user_id, match, days, flagged) {
    const until = new Date(Date.now() + Math.max(1, days) * DAY);
    await database_1.User.update({ id: user_id }, { suspended_until: until });
    await revokeUserSessions(user_id, "Suspended by automatic moderation");
    const slur = match.rule !== "word";
    const issuer = await (0, systemAccounts_1.getSystemAccount)("official").catch(() => null);
    const violation = await (0, safetyNotices_1.issueViolation)(user_id, {
        classification_type: slur ? schemas_1.ClassificationType.HATEFUL_CONDUCT : schemas_1.ClassificationType.UNKNOWN,
        description: slur
            ? "Automatic moderation found a racial slur in content you posted. The content was removed and your account was suspended."
            : `Automatic moderation found a blocked word from the "${match.list?.name ?? "blocked words"}" list. The content was removed and your account was suspended.`,
        actions: [
            { action_type: schemas_1.ClassificationActionType.TEMP_BAN, descriptions: [`Your account is suspended until ${until.toUTCString()}.`] },
            { action_type: schemas_1.ClassificationActionType.USER_MESSAGE_REMOVAL, descriptions: ["The flagged content was removed."] },
        ],
        expires_in_days: Math.max(days, util_1.Config.get().automod.slurs.violationDays),
    }, issuer?.id ?? user_id, flagged ? [{ type: "message", id: flagged.id, content: (0, SlurMatcher_1.redactExcerpt)(flagged.content, match.matched, 300), attachments: [] }] : []).catch((error) => {
        console.error("[Automod] couldn't record a violation", error);
        return null;
    });
    return { until, violation_id: violation?.id ?? null };
}
async function applyAutomodMatch(opts) {
    const plan = matchPlan(opts.match);
    const key = opts.match.rule === "word" ? "wordLists" : "slurs";
    const author = await database_1.User.findOne({
        where: { id: opts.user_id },
        select: { id: true, username: true, system: true, flags: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true },
    });
    if (author && (await (0, automodPolicy_1.exemptionFrom)(key, author, opts.guild_id)))
        return { action: "log", entry: null, blocked: false };
    const exempt = !author || author.system || (BigInt(author.flags ?? 0) & BigInt(schemas_1.UserFlags.FLAGS.SYSTEM)) !== 0n;
    const isName = exports.NAME_SOURCES.includes(opts.source);
    const dryRun = (0, automodPolicy_1.rulePolicy)(key).dryRun;
    const refused = isName ? "block" : "delete";
    const base = {
        user_id: opts.user_id,
        username: author?.username,
        rule: ruleOf(opts.match),
        match: opts.match,
        source: opts.source,
        text: opts.text,
        guild_id: opts.guild_id,
        channel_id: opts.channel_id,
        message_id: opts.message_id,
        report_id: opts.report_id,
    };
    if (plan.action === "log" || dryRun) {
        const entry = await recordAutomodAction({ ...base, action: "log", would_action: dryRun && plan.action !== "log" ? plan.action : null });
        return { action: "log", entry, blocked: false };
    }
    let action = refused;
    let suspension = null;
    if (!exempt && plan.action === "suspend") {
        suspension = await suspendForMatch(opts.user_id, opts.match, plan.days, opts.message_id ? { id: opts.message_id, content: opts.text } : undefined);
        action = "suspend";
    }
    else if (!exempt && author && (plan.action === "timeout" || plan.action === "hold" || plan.action === "disable")) {
        const { applySpamAction } = await import("./spamGuard.js");
        const result = await applySpamAction(author, plan.action, { guild_ids: opts.guild_id ? [opts.guild_id] : [], reason: `Automod: ${ruleOf(opts.match)}` });
        action = result.taken === "delete" ? refused : result.taken;
        suspension = result.until ? { until: result.until, violation_id: null } : null;
    }
    const entry = await recordAutomodAction({ ...base, action, suspended_until: suspension?.until, violation_id: suspension?.violation_id });
    if (action === "suspend" && plan.wipe)
        deleteAllUserMessages(opts.user_id)
            .then((count) => database_1.AutomodAction.update({ id: entry.id }, { deleted_messages: count }))
            .catch((error) => console.error("[Automod] couldn't delete a suspended user's messages", error));
    return { action, entry, blocked: true };
}
async function enforceMessageAutomod(opts) {
    const match = instanceAutomodMatch(opts.text);
    if (!match)
        return;
    const { blocked } = await applyAutomodMatch({ ...opts, match, source: opts.edit ? "message_edit" : "message" });
    if (blocked)
        throw new util_1.ApiError("Your message was blocked by this instance's automatic moderation.", 200000, 400);
}
async function enforceNameAutomod(opts) {
    const match = instanceAutomodMatch(opts.name, true);
    if (!match || !opts.name)
        return;
    const { blocked } = await applyAutomodMatch({ user_id: opts.user_id, match, text: opts.name, source: opts.source, guild_id: opts.guild_id, channel_id: opts.channel_id });
    if (blocked)
        throw (0, util_1.FieldErrors)({ [opts.field]: { code: "NAME_NOT_ALLOWED", message: "Choose a different name. This name is not allowed on this instance." } });
}
async function automodVerifiedReport(opts) {
    const { slurs } = util_1.Config.get().automod;
    if (!slurs.enabled || !slurs.actOnVerifiedReports)
        return null;
    const match = instanceAutomodMatch(opts.content);
    if (!match || match.rule === "word")
        return null;
    if (opts.message_id && (await database_1.AutomodAction.exists({ where: { message_id: opts.message_id, source: "report" } })))
        return null;
    const message = opts.message_id ? await database_1.Message.findOne({ where: { id: opts.message_id }, select: { id: true, channel_id: true, guild_id: true } }) : null;
    if (message)
        await database_1.Message.delete({ id: message.id }).then(() => (0, util_1.emitEvent)({
            event: "MESSAGE_DELETE_BULK",
            channel_id: message.channel_id,
            data: { ids: [message.id], channel_id: message.channel_id, guild_id: message.guild_id ?? undefined },
        }));
    return applyAutomodMatch({ ...opts, match, text: opts.content, source: "report" });
}
async function reverseAutomodAction(entry, staff_id, reversal) {
    const suspended = entry.action === "suspend" || (entry.action === "federation_block" && !!entry.suspended_until);
    if (entry.user_id && suspended) {
        const user = await database_1.User.findOne({ where: { id: entry.user_id }, select: { id: true, suspended_until: true } });
        if (user?.suspended_until && (!entry.suspended_until || new Date(user.suspended_until).getTime() <= new Date(entry.suspended_until).getTime() + 1000))
            await database_1.User.update({ id: user.id }, { suspended_until: null });
    }
    if (entry.user_id && (entry.action === "disable" || (entry.action === "federation_block" && !entry.suspended_until)))
        await database_1.User.update({ id: entry.user_id }, { disabled: false, flags: () => `flags & ~${schemas_1.UserFlags.FLAGS.DISABLED}` });
    if (entry.user_id && entry.action === "timeout") {
        const { liftSpamMute } = await import("./spamGuard.js");
        await liftSpamMute(entry.user_id);
        if (entry.guild_id) {
            await database_1.Member.update({ id: entry.user_id, guild_id: entry.guild_id }, { communication_disabled_until: null });
            const { emitMemberUpdate } = await import("./safety.js");
            await emitMemberUpdate(entry.guild_id, entry.user_id).catch(() => undefined);
        }
    }
    if (entry.user_id && entry.action === "federation_block") {
        const { unblockFederatedUser } = await import("./spamGuard.js");
        await unblockFederatedUser(entry.user_id);
    }
    if (entry.user_id && entry.action === "hold")
        await database_1.User.update({ id: entry.user_id, join_status: "pending" }, { join_status: "approved" });
    if (entry.user_id && entry.rule === "quarantine") {
        const { clearQuarantine } = await import("./quarantine.js");
        await clearQuarantine(entry.user_id);
    }
    if (entry.violation_id)
        await database_1.UserViolation.update({ id: entry.violation_id }, { appeal_status: schemas_1.AppealStatusValue.CLASSIFICATION_INVALIDATED });
    if (reversal === "not_a_match") {
        const matched = (await database_1.AutomodAction.findOne({ where: { id: entry.id }, select: { id: true, matched: true } }))?.matched?.trim();
        if (matched) {
            const automod = util_1.Config.get().automod;
            if (!automod.allowList.includes(matched)) {
                automod.allowList = [...automod.allowList, matched].slice(-500);
                await util_1.Config.set({ automod });
            }
        }
    }
    await database_1.AutomodAction.update({ id: entry.id }, { reversed: true, reversed_at: new Date(), reversed_by: staff_id, reversal });
}
const loginKey = (user_id, ip) => (ip ? `automod-login:${user_id}:${(0, RateLimit_1.addressBucket)((0, accountIps_1.normalizeIp)(ip) ?? undefined)}` : `automod-login:${user_id}`);
const ACCOUNT_WIDE_FACTOR = 10;
const lockedRow = async (key, max) => {
    const row = await database_1.RateLimit.findOne({ where: { id: key } });
    return row && row.expires_at.getTime() > Date.now() && row.hits >= max ? row : null;
};
async function knownAddress(user_id, ip) {
    const variants = ip ? (0, accountIps_1.ipVariants)(ip) : [];
    if (!variants.length)
        return false;
    return (await database_1.Session.exists({ where: { user_id, last_seen_ip: (0, typeorm_1.In)(variants) } })) || (await database_1.User.exists({ where: { id: user_id, registration_ip: (0, typeorm_1.In)(variants) } }));
}
async function assertLoginNotLocked(user_id, ip) {
    const { maxFailedAttemptsPerAccount } = util_1.Config.get().automod.login;
    if (!maxFailedAttemptsPerAccount)
        return;
    const row = (await lockedRow(loginKey(user_id, ip), maxFailedAttemptsPerAccount)) ??
        ((await lockedRow(loginKey(user_id), maxFailedAttemptsPerAccount * ACCOUNT_WIDE_FACTOR)) && !(await knownAddress(user_id, ip))
            ? await database_1.RateLimit.findOne({ where: { id: loginKey(user_id) } })
            : null);
    if (!row)
        return;
    const minutes = Math.max(1, Math.ceil((row.expires_at.getTime() - Date.now()) / 60000));
    throw (0, util_1.FieldErrors)({
        login: { code: "ACCOUNT_LOGIN_LOCKED", message: `Too many failed sign-ins for this account. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
        password: { code: "ACCOUNT_LOGIN_LOCKED", message: `Too many failed sign-ins for this account. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
    });
}
async function recordFailedLogin(user_id, ip) {
    const { maxFailedAttemptsPerAccount, lockoutMinutes } = util_1.Config.get().automod.login;
    if (!maxFailedAttemptsPerAccount)
        return;
    const window = Math.max(1, lockoutMinutes) * 60;
    await Promise.all([
        database_1.RateLimit.hit(loginKey(user_id, ip), user_id, maxFailedAttemptsPerAccount, window),
        database_1.RateLimit.hit(loginKey(user_id), user_id, maxFailedAttemptsPerAccount * ACCOUNT_WIDE_FACTOR, window),
    ]).catch(() => undefined);
}
const clearFailedLogins = (user_id, ip) => database_1.RateLimit.delete({ id: loginKey(user_id, ip) }).catch(() => undefined);
exports.clearFailedLogins = clearFailedLogins;
const registerKey = (ip) => `automod-register:${ip}`;
async function assertRegistrationAllowedForIp(ip, username) {
    const max = util_1.Config.get().automod.registration.maxAccountsPerIpPerDay;
    const policy = (0, automodPolicy_1.rulePolicy)("ipLimit");
    if (!max || !policy.enabled)
        return;
    const { isIpCapExempt } = await import("./ipAccountCaps.js");
    if (isIpCapExempt(ip))
        return;
    const row = await database_1.RateLimit.findOne({ where: { id: registerKey(ip) } });
    if (!row || row.expires_at.getTime() <= Date.now() || row.hits < max)
        return;
    await recordAutomodAction({
        username: username?.slice(0, 64) ?? null,
        rule: "ip_limit",
        source: "registration",
        action: policy.dryRun ? "log" : "block",
        would_action: policy.dryRun ? "block" : null,
    }).catch(() => undefined);
    if (policy.dryRun)
        return;
    throw (0, util_1.FieldErrors)({
        username: { code: "TOO_MANY_REGISTRATIONS", message: "Too many accounts were created from your network today. Try again tomorrow." },
    });
}
async function recordRegistrationForIp(ip) {
    const max = util_1.Config.get().automod.registration.maxAccountsPerIpPerDay;
    if (!max)
        return;
    const { isIpCapExempt } = await import("./ipAccountCaps.js");
    if (isIpCapExempt(ip))
        return;
    await database_1.RateLimit.hit(registerKey(ip), ip, max, 24 * 60 * 60).catch(() => undefined);
}
//# sourceMappingURL=instanceAutomod.js.map