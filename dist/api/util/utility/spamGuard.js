"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.spamAttachmentHashes = exports.accountCreatedAt = exports.ENCRYPTED_PLACEHOLDER = exports.spamDetector = void 0;
exports.restoreSpamState = restoreSpamState;
exports.deleteSpamMessages = deleteSpamMessages;
exports.blockFederatedUser = blockFederatedUser;
exports.unblockFederatedUser = unblockFederatedUser;
exports.applySpamAction = applySpamAction;
exports.checkSpam = checkSpam;
exports.logRestrictionOnce = logRestrictionOnce;
exports.checkContactSpam = checkContactSpam;
exports.messageAttachmentFacts = messageAttachmentFacts;
exports.liftSpamMute = liftSpamMute;
const node_crypto_1 = require("node:crypto");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const SpamDetector_1 = require("@spacebar/util/util/SpamDetector");
const schemas_1 = require("@spacebar/schemas");
const instanceAutomod_1 = require("./instanceAutomod");
const raidIncidents_1 = require("./raidIncidents");
const scamGuard_1 = require("./scamGuard");
const automodReports_1 = require("./automodReports");
const safety_1 = require("./safety");
const automodPolicy_1 = require("./automodPolicy");
const AutomodPolicy_1 = require("@spacebar/util/util/AutomodPolicy");
const staffDisable_1 = require("./staffDisable");
exports.spamDetector = new SpamDetector_1.SpamDetector();
const muteKey = (user_id) => `spam-mute:${user_id}`;
const strikeKey = (user_id) => `spam-strikes:${user_id}`;
const instanceMutes = new Map();
let restored = null;
function restoreSpamState() {
    restored ??= (async () => {
        const mutes = await database_1.RateLimit.find({ where: { id: (0, typeorm_1.Like)("spam-mute:%"), expires_at: (0, typeorm_1.MoreThan)(new Date()) }, select: { id: true, executor_id: true, expires_at: true } });
        for (const mute of mutes)
            instanceMutes.set(mute.executor_id, new Date(mute.expires_at).getTime());
        await (0, safety_1.restoreRaidState)();
    })().catch((error) => console.error("[Spam] couldn't restore spam state", error));
    return restored;
}
const describeHit = (hit) => hit.term ??
    Object.entries(hit.detail)
        .map(([key, value]) => `${key.replace(/_/g, " ")} ${value}`)
        .join(", ");
exports.ENCRYPTED_PLACEHOLDER = "🔒 Encrypted message";
const accountCreatedAt = (user_id, account) => (0, automodPolicy_1.createdAtOf)({ ...account, id: user_id });
exports.accountCreatedAt = accountCreatedAt;
const isSystemUser = (user) => !!user.system || (BigInt(user.flags ?? 0) & BigInt(schemas_1.UserFlags.FLAGS.SYSTEM)) !== 0n;
async function deleteSpamMessages(refs, retry = true) {
    const ids = [...new Set(refs.map((ref) => ref.id))];
    if (!ids.length)
        return 0;
    const found = await database_1.Message.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, channel_id: true, guild_id: true } });
    if (found.length) {
        await database_1.Message.delete({ id: (0, typeorm_1.In)(found.map((message) => message.id)) });
        for (const [channel_id, list] of Map.groupBy(found.filter((message) => message.channel_id), (message) => message.channel_id))
            await (0, util_1.emitEvent)({
                event: "MESSAGE_DELETE_BULK",
                channel_id,
                data: { ids: list.map((message) => message.id), channel_id, guild_id: list[0].guild_id ?? undefined },
            });
    }
    const missing = refs.filter((ref) => !found.some((message) => message.id === ref.id));
    if (retry && missing.length)
        setTimeout(() => deleteSpamMessages(missing, false).catch(() => undefined), 3000).unref?.();
    return found.length;
}
async function blockFederatedUser(user_id, reason, actor_id) {
    const { canonicalOf } = await import("./federationIds.js");
    const { invalidateDirectory } = await import("./federation.js");
    const { invalidateTrust } = await import("./federationNetwork.js");
    const target = (await canonicalOf(user_id)).toLowerCase();
    if (!(await database_1.FederationBlock.exists({ where: { kind: "user", target } })))
        await database_1.FederationBlock.create({ id: util_1.Snowflake.generate(), kind: "user", target, reason, created_at: new Date(), created_by: actor_id ?? null }).save();
    invalidateDirectory();
    invalidateTrust();
    return target;
}
async function unblockFederatedUser(user_id) {
    const { canonicalOf } = await import("./federationIds.js");
    const { invalidateDirectory } = await import("./federation.js");
    const { invalidateTrust } = await import("./federationNetwork.js");
    await database_1.FederationBlock.delete({ kind: "user", target: (await canonicalOf(user_id)).toLowerCase() });
    invalidateDirectory();
    invalidateTrust();
}
async function timeoutInGuilds(user_id, guild_ids, minutes) {
    const until = new Date(Date.now() + Math.max(1, minutes) * 60 * 1000);
    const guilds = guild_ids.length ? await database_1.Guild.find({ where: { id: (0, typeorm_1.In)(guild_ids) }, select: { id: true, owner_id: true } }) : [];
    let applied = 0;
    for (const guild of guilds) {
        if (guild.owner_id === user_id)
            continue;
        const result = await database_1.Member.update({ id: user_id, guild_id: guild.id }, { communication_disabled_until: until });
        if (!result.affected)
            continue;
        applied++;
        await (0, safety_1.emitMemberUpdate)(guild.id, user_id).catch(() => undefined);
    }
    return { until, applied };
}
async function muteOnInstance(user_id, minutes) {
    const seconds = Math.max(1, minutes) * 60;
    const row = await database_1.RateLimit.hit(muteKey(user_id), user_id, 1, seconds);
    instanceMutes.set(user_id, row.expires_at.getTime());
    return row.expires_at;
}
async function applySpamAction(user, action, opts) {
    const config = util_1.Config.get().automod.spam;
    if (action === "log" || action === "delete")
        return { taken: action, until: null };
    if (action === "timeout") {
        const { until, applied } = opts.guild_ids.length ? await timeoutInGuilds(user.id, opts.guild_ids, config.timeoutMinutes) : { until: null, applied: 0 };
        if (opts.guild_ids.length)
            return applied ? { taken: "timeout", until } : { taken: "delete", until: null };
        return { taken: "timeout", until: await muteOnInstance(user.id, config.timeoutMinutes) };
    }
    const until = action === "suspend" ? new Date(Date.now() + Math.max(1, config.suspendHours) * 60 * 60 * 1000) : null;
    if (action === "suspend")
        await database_1.User.update({ id: user.id }, { suspended_until: until });
    else if (action === "hold") {
        if (!user.federated_instance)
            await database_1.User.update({ id: user.id }, { join_status: "pending" });
    }
    else
        await database_1.User.update({ id: user.id }, (0, staffDisable_1.staffDisableColumns)());
    await (0, instanceAutomod_1.revokeUserSessions)(user.id, action === "suspend" ? "Suspended by automod" : action === "hold" ? "Held for review by automod" : "Disabled by automod");
    if (user.federated_instance) {
        await blockFederatedUser(user.id, opts.reason, opts.actor_id);
        return { taken: "federation_block", until };
    }
    return { taken: action, until };
}
async function checkSpam(check) {
    await restoreSpamState();
    if (check.system || check.rights?.has("BYPASS_RATE_LIMITS"))
        return;
    const muted = instanceMutes.get(check.user_id);
    if (muted && muted > Date.now())
        throw new util_1.ApiError(`You are sending messages too fast. Try again after ${new Date(muted).toUTCString()}.`, 200000, 400);
    if (muted)
        instanceMutes.delete(check.user_id);
    const config = util_1.Config.get().automod.spam;
    const permission = check.permission;
    const createdAt = (0, exports.accountCreatedAt)(check.user_id, check.account);
    const content = check.encrypted || check.content?.trim() === exports.ENCRYPTED_PLACEHOLDER ? null : check.content;
    const scam = check.bot ? null : (0, scamGuard_1.scamMatchFor)(content, createdAt);
    const scamHits = scam
        ? [{ rule: "scam_link", action: util_1.Config.get().automod.scam.action, users: [check.user_id], messages: [], repeat: false, detail: {}, term: (0, scamGuard_1.describeScam)(scam) }]
        : [];
    const detected = exports.spamDetector.inspect({
        id: check.message_id,
        user_id: check.user_id,
        channel_id: check.channel.id,
        guild_id: check.channel.guild_id ?? null,
        content,
        accountCreatedAt: createdAt,
        canMentionEveryone: !!permission?.has("MENTION_EVERYONE"),
        moderator: !!check.bot || !!permission?.has("MANAGE_GUILD"),
        dm: !check.channel.guild_id,
        edit: check.edit,
        attachments: check.attachments,
        ignoredLinkHosts: [...(config.ignoreLinkDomains ?? []), ...(0, scamGuard_1.ownHosts)()],
        knownRecipient: check.knownRecipient,
    }, config);
    const hits = await withPolicies([...scamHits, ...detected], check);
    if (!hits.length)
        return;
    await enforceSpamHits(hits, check).catch((error) => console.error("[Spam] couldn't act on spam", error));
    const blocking = hits.filter((hit) => hit.action !== "log" && hit.users.includes(check.user_id));
    if (blocking.some((hit) => hit.rule === "scam_link"))
        throw new util_1.ApiError("Your message was blocked because it links to a site that looks like a scam or phishing page.", 200000, 400);
    if (blocking.length)
        throw new util_1.ApiError("Your message was blocked by this instance's spam protection.", 200000, 400);
}
async function withPolicies(hits, check) {
    if (!hits.length)
        return hits;
    const others = [...new Set(hits.flatMap((hit) => hit.users))].filter((id) => id !== check.user_id);
    const accounts = others.length
        ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(others) }, select: { id: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true } })
        : [];
    const subjects = new Map(accounts.map((account) => [account.id, account]));
    subjects.set(check.user_id, { ...check.account, id: check.user_id, bot: !!check.bot });
    const ruled = [];
    for (const hit of hits) {
        const key = (0, AutomodPolicy_1.policyKeyOf)(hit.rule);
        if (!key) {
            ruled.push(hit);
            continue;
        }
        const users = [];
        for (const id of hit.users)
            if (!(await (0, automodPolicy_1.exemptionFrom)(key, subjects.get(id) ?? { id }, check.channel.guild_id)))
                users.push(id);
        if (!users.length)
            continue;
        const dryRun = (0, automodPolicy_1.rulePolicy)(key).dryRun && hit.action !== "log";
        ruled.push({
            ...hit,
            users,
            messages: hit.messages.filter((message) => users.includes(message.user_id)),
            action: dryRun ? "log" : hit.action,
            wouldAction: dryRun ? hit.action : hit.wouldAction,
        });
    }
    return ruled;
}
const restrictionLogged = new Map();
function logRestrictionOnce(key, windowMs = 10 * 60 * 1000) {
    const now = Date.now();
    for (const [stored, at] of restrictionLogged)
        if (now - at > windowMs)
            restrictionLogged.delete(stored);
    if (restrictionLogged.has(key))
        return false;
    restrictionLogged.set(key, now);
    return true;
}
async function checkContactSpam(check) {
    await restoreSpamState();
    if (check.system || check.bot || check.rights?.has("BYPASS_RATE_LIMITS"))
        return;
    const muted = instanceMutes.get(check.user_id);
    if (muted && muted > Date.now())
        throw new util_1.ApiError(`This account can't start conversations right now because of spam. Try again after ${new Date(muted).toUTCString()}.`, 40003, 429);
    if (muted)
        instanceMutes.delete(check.user_id);
    const config = util_1.Config.get().automod.spam;
    const now = Date.now();
    const createdAt = (0, exports.accountCreatedAt)(check.user_id, check.account);
    const dms = config.dms;
    const subject = { ...check.account, id: check.user_id, bot: !!check.bot };
    if (check.kind === "dm" &&
        dms.enabled &&
        !check.federated &&
        dms.newAccountHours > 0 &&
        dms.newAccountDmsPerHour > 0 &&
        now - createdAt < dms.newAccountHours * 60 * 60 * 1000 &&
        exports.spamDetector.recentContacts(check.user_id, "dm", 60 * 60 * 1000, now) >= dms.newAccountDmsPerHour &&
        !exports.spamDetector.hasContact(check.user_id, "dm", check.target_id) &&
        !(await (0, automodPolicy_1.exemptionFrom)("dmSpam", subject))) {
        const dryRun = (0, automodPolicy_1.rulePolicy)("dmSpam").dryRun;
        if (logRestrictionOnce(`first-dms:${check.user_id}`))
            await (0, instanceAutomod_1.recordAutomodAction)({
                user_id: check.user_id,
                rule: "dm_spam",
                term: `new account opened ${dms.newAccountDmsPerHour} DMs in an hour`,
                source: "direct_message",
                action: dryRun ? "log" : "block",
                would_action: dryRun ? "block" : null,
            }).catch(() => undefined);
        if (!dryRun)
            throw new util_1.ApiError(`New accounts can start ${dms.newAccountDmsPerHour} new conversation${dms.newAccountDmsPerHour === 1 ? "" : "s"} an hour for their first ${dms.newAccountHours} hours. Try again later.`, util_1.DiscordApiErrors.OPENING_DIRECT_MESSAGES_TOO_FAST.code, 429);
    }
    const asCheck = {
        user_id: check.user_id,
        channel: { id: "", guild_id: null },
        message_id: "",
        rights: check.rights,
        bot: check.bot,
        account: check.account,
        source: check.kind === "friend" ? "friend_request" : "direct_message",
    };
    const hits = await withPolicies(exports.spamDetector.contact({ user_id: check.user_id, target_id: check.target_id, kind: check.kind, accountCreatedAt: createdAt, at: now }, config), asCheck);
    if (!hits.length)
        return;
    await enforceSpamHits(hits, asCheck).catch((error) => console.error("[Spam] couldn't act on contact spam", error));
    if (hits.some((hit) => hit.action !== "log"))
        throw new util_1.ApiError(check.kind === "friend"
            ? "You are sending friend requests too fast. This instance's spam protection stopped this one."
            : "You are opening direct messages too fast. This instance's spam protection stopped this one.", util_1.DiscordApiErrors.OPENING_DIRECT_MESSAGES_TOO_FAST.code, 429);
}
async function enforceSpamHits(hits, check) {
    const fresh = hits.filter((hit) => !hit.repeat);
    if (!fresh.length)
        return;
    const config = util_1.Config.get().automod.spam;
    const ids = [...new Set(fresh.flatMap((hit) => hit.users))];
    const snap = await (0, util_1.loadStaffRoles)();
    const accounts = await database_1.User.find({
        where: { id: (0, typeorm_1.In)(ids) },
        select: { id: true, username: true, federated_instance: true, rights: true, system: true, flags: true },
    });
    const targets = new Map(accounts
        .filter((user) => user.id === check.user_id || (!isSystemUser(user) && !(0, util_1.effectiveRightsSync)(user.id, user.rights, snap).has("BYPASS_RATE_LIMITS")))
        .map((user) => [user.id, user]));
    const planned = new Map();
    for (const hit of fresh)
        for (const id of hit.users)
            if (targets.has(id))
                planned.set(id, (0, SpamDetector_1.strongerSpamAction)(planned.get(id) ?? "log", hit.action));
    if (config.escalateAfterStrikes > 0)
        for (const [id, action] of planned) {
            if (action === "log")
                continue;
            const strikes = await database_1.RateLimit.hit(strikeKey(id), id, config.escalateAfterStrikes, Math.max(1, config.strikeWindowHours) * 60 * 60).catch(() => null);
            if (strikes && strikes.hits >= config.escalateAfterStrikes)
                planned.set(id, (0, SpamDetector_1.escalateSpamAction)(action));
        }
    const deletable = fresh
        .filter((hit) => !hit.wouldAction)
        .flatMap((hit) => hit.messages)
        .filter((ref) => ref.id !== check.message_id && (planned.get(ref.user_id) ?? "log") !== "log");
    const deletedBy = new Map();
    if (deletable.length) {
        await deleteSpamMessages(deletable);
        for (const ref of deletable)
            deletedBy.set(ref.user_id, (deletedBy.get(ref.user_id) ?? 0) + 1);
    }
    const outcome = new Map();
    for (const [id, action] of planned) {
        const user = targets.get(id);
        const guild_ids = [
            ...new Set([check.channel.guild_id, ...deletable.filter((ref) => ref.user_id === id).map((ref) => ref.guild_id)].filter((value) => !!value)),
        ];
        outcome.set(id, await applySpamAction(user, action, { guild_ids, reason: `Spam protection: ${fresh.map((hit) => hit.rule).join(", ")}` }));
    }
    for (const hit of fresh) {
        const users = hit.users.filter((id) => targets.has(id));
        if (!users.length)
            continue;
        if (hit.wouldAction) {
            for (const id of users)
                await (0, instanceAutomod_1.recordAutomodAction)({
                    user_id: id,
                    username: targets.get(id)?.username,
                    rule: hit.rule,
                    term: describeHit(hit).slice(0, 200),
                    source: check.source ?? (check.edit ? "message_edit" : check.channel.guild_id ? "message" : "direct_message"),
                    action: "log",
                    would_action: hit.wouldAction,
                    text: check.content ?? "",
                    guild_id: check.channel.guild_id ?? null,
                    channel_id: check.channel.id || null,
                    message_id: id === check.user_id && check.message_id ? check.message_id : null,
                }).catch((error) => console.error("[Spam] couldn't log a dry run", error));
            continue;
        }
        const incident = await (0, raidIncidents_1.recordIncident)({
            guild_id: check.channel.guild_id ?? null,
            kind: hit.rule,
            user_ids: users,
            deleted_messages: hit.messages.filter((ref) => ref.id !== check.message_id && users.includes(ref.user_id) && planned.get(ref.user_id) !== "log").length,
            details: { channel_id: check.channel.id || null, last: hit.detail },
        }).catch((error) => {
            console.error("[Spam] couldn't record an incident", error);
            return null;
        });
        for (const id of users) {
            const result = outcome.get(id);
            await (0, instanceAutomod_1.recordAutomodAction)({
                user_id: id,
                username: targets.get(id)?.username,
                rule: hit.rule,
                term: describeHit(hit).slice(0, 200),
                source: check.source ?? (check.edit ? "message_edit" : check.channel.guild_id ? "message" : "direct_message"),
                action: result?.taken ?? hit.action,
                text: check.content ?? "",
                guild_id: check.channel.guild_id ?? null,
                channel_id: check.channel.id || null,
                message_id: id === check.user_id && check.message_id ? check.message_id : null,
                suspended_until: result?.until ?? null,
                deleted_messages: deletedBy.get(id) ?? 0,
                incident_id: incident?.id ?? null,
            }).catch((error) => console.error("[Spam] couldn't log spam", error));
        }
        for (const id of users) {
            const user = targets.get(id);
            if (!user?.federated_instance)
                continue;
            (0, automodReports_1.reportToHomeInstance)(user, { rule: hit.rule, action: outcome.get(id)?.taken ?? hit.action, excerpt: check.content ?? "", detail: describeHit(hit) }).catch((error) => console.error("[Automod] couldn't report to the home instance", error?.message ?? error));
        }
        if (check.channel.guild_id && (hit.rule === "everyone_spam" || hit.rule === "mention_spam"))
            for (const id of users)
                await (0, safety_1.recordMentionSpam)(check.channel.guild_id, id).catch((error) => console.error("[Spam] mention raid check failed", error));
    }
}
async function messageAttachmentFacts(files, declared, user_id, channel_id) {
    const cloud = declared.flatMap((attachment) => {
        const path = attachment?.uploaded_filename;
        return typeof path === "string" ? [path] : [];
    });
    const rows = cloud.length
        ? await database_1.CloudAttachment.find({
            where: { uploadFilename: (0, typeorm_1.In)(cloud), userId: user_id, channelId: channel_id },
            select: { id: true, uploadFilename: true, contentHash: true, size: true },
        })
        : [];
    return [
        ...cloud.map((path) => {
            const row = rows.find((entry) => entry.uploadFilename === path);
            return { hash: row?.contentHash ?? null, size: row?.size ?? 0 };
        }),
        ...files.map((file) => ({ hash: file.buffer ? (0, node_crypto_1.createHash)("sha256").update(file.buffer).digest("hex") : null, size: file.buffer?.length ?? 0 })),
    ];
}
const spamAttachmentHashes = (facts) => {
    const { minBytes } = util_1.Config.get().automod.spam.attachments;
    return facts.flatMap((fact) => (fact.hash && fact.size >= minBytes ? [fact.hash] : []));
};
exports.spamAttachmentHashes = spamAttachmentHashes;
function liftSpamMute(user_id) {
    instanceMutes.delete(user_id);
    return database_1.RateLimit.delete({ id: muteKey(user_id) });
}
//# sourceMappingURL=spamGuard.js.map