"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.safetyChannelId = void 0;
exports.joinThresholdScale = joinThresholdScale;
exports.emitMemberUpdate = emitMemberUpdate;
exports.postGuildSystemMessage = postGuildSystemMessage;
exports.recordGuildJoin = recordGuildJoin;
exports.recordGuildMemberDm = recordGuildMemberDm;
exports.mentionRaidActive = mentionRaidActive;
exports.clearMentionRaid = clearMentionRaid;
exports.resolveGuildRaid = resolveGuildRaid;
exports.recordMentionSpam = recordMentionSpam;
exports.restoreRaidState = restoreRaidState;
exports.assertGuildVerification = assertGuildVerification;
exports.applyExplicitContentFilter = applyExplicitContentFilter;
exports.assertCanInteract = assertCanInteract;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const GuildVerification_1 = require("@spacebar/util/util/GuildVerification");
const RestrictionError_1 = require("@spacebar/util/util/RestrictionError");
const instanceAutomod_1 = require("./instanceAutomod");
const raidIncidents_1 = require("./raidIncidents");
const systemAccounts_1 = require("./systemAccounts");
const automodPolicy_1 = require("./automodPolicy");
const EMPTY_INCIDENTS = {
    invites_disabled_until: null,
    dms_disabled_until: null,
    dm_spam_detected_at: null,
    raid_detected_at: null,
};
const ALERT_COOLDOWN = 60 * 60 * 1000;
const MAX_PAUSE_MINUTES = 24 * 60;
const HOUR = 60 * 60 * 1000;
const joinLog = new Map();
const activeJoinRaids = new Map();
const joinRates = new Map();
const JOIN_RATE_MEMORY = 6 * HOUR;
const USUAL_JOIN_HEADROOM = 3;
const MEMBER_SHARE_PER_WINDOW = 0.005;
function joinThresholdScale(guild_id, now, windowMs, memberCount, joinThreshold) {
    const previous = joinRates.get(guild_id);
    const decayed = previous ? previous.score * Math.exp(-(now - previous.at) / JOIN_RATE_MEMORY) : 0;
    joinRates.set(guild_id, { score: decayed + 1, at: now });
    if (joinThreshold <= 0)
        return 1;
    const usualPerWindow = (decayed * windowMs) / JOIN_RATE_MEMORY;
    return Math.max(1, (USUAL_JOIN_HEADROOM * usualPerWindow) / joinThreshold, (memberCount * MEMBER_SHARE_PER_WINDOW) / joinThreshold);
}
const dmLog = new Map();
const mentionLog = new Map();
const mentionRaids = new Map();
async function emitMemberUpdate(guild_id, user_id) {
    const updated = await database_1.Member.findOneOrFail({
        where: { id: user_id, guild_id },
        relations: { user: true, roles: true },
    });
    await (0, util_1.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data: {
            ...updated.toPublicMember(),
            guild_id,
            user: updated.user.toPublicUser(),
            roles: updated.roles.map((x) => x.id).filter((id) => id !== guild_id),
        },
    });
}
const prune = (entries, since, at) => entries.filter((entry) => at(entry) >= since);
async function postGuildSystemMessage(opts) {
    if (!(await database_1.Channel.exists({ where: { id: opts.channel_id, guild_id: opts.guild_id } })))
        return null;
    const message = database_1.Message.create({
        type: opts.type,
        guild_id: opts.guild_id,
        channel_id: opts.channel_id,
        author: opts.author,
        content: opts.content ?? "",
        timestamp: new Date(),
        reactions: [],
        attachments: [],
        embeds: opts.embeds ?? [],
        sticker_items: [],
        edited_timestamp: undefined,
        mentions: [],
        mention_channels: [],
        mention_roles: [],
        mention_everyone: false,
    });
    await message.insert();
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id: opts.channel_id,
            data: message.toJSON(),
        }),
        database_1.Channel.advanceLastMessage(opts.channel_id, message.id),
    ]);
    return message;
}
const safetyChannelId = (guild) => guild.safety_alerts_channel_id ?? guild.public_updates_channel_id ?? null;
exports.safetyChannelId = safetyChannelId;
const raidAlertsEnabled = (guild) => !guild.features.includes("RAID_ALERTS_DISABLED") &&
    (guild.features.includes("COMMUNITY") || guild.features.includes("NON_COMMUNITY_RAID_ALERTS") || !!guild.safety_alerts_channel_id);
async function notify(guild, fields) {
    const channel_id = (0, exports.safetyChannelId)(guild);
    if (!channel_id || !raidAlertsEnabled(guild))
        return null;
    return postGuildSystemMessage({
        guild_id: guild.id,
        channel_id,
        author: await (0, systemAccounts_1.getSystemAccount)("official"),
        type: schemas_1.MessageType.AUTO_MODERATION_ACTION,
        embeds: [
            {
                type: schemas_1.EmbedType.auto_moderation_notification,
                fields: Object.entries(fields).map(([name, value]) => ({ name, value, inline: false })),
            },
        ],
    });
}
async function flagIncident(guild_id, key, fields, pause) {
    const guild = await database_1.Guild.findOne({ where: { id: guild_id } });
    if (!guild)
        return false;
    const previous = guild.incidents_data?.[key];
    if (previous && Date.now() - new Date(previous).getTime() < ALERT_COOLDOWN)
        return false;
    const now = new Date();
    const minutes = Math.min(Math.max(Math.round(pause?.minutes ?? 0), 0), MAX_PAUSE_MINUTES);
    const paused = pause ? guild.incidents_data?.[pause.key] : null;
    const pauseUntil = pause && minutes && !(paused && new Date(paused).getTime() > now.getTime()) ? new Date(now.getTime() + minutes * 60 * 1000).toISOString() : null;
    guild.incidents_data = {
        ...EMPTY_INCIDENTS,
        ...guild.incidents_data,
        [key]: now.toISOString(),
        ...(pause && pauseUntil ? { [pause.key]: pauseUntil, lockdown_duration_hours: Math.max(1, Math.round(minutes / 60)) } : {}),
    };
    await database_1.Guild.update({ id: guild_id }, { incidents_data: guild.incidents_data });
    await database_1.Guild.emitUpdate(guild_id);
    await notify(guild, {
        notification_type: "raid",
        raid_datetime: now.toISOString(),
        decision_id: util_1.Snowflake.generate(),
        ...fields,
    });
    const channel_id = (0, exports.safetyChannelId)(guild);
    if (pauseUntil && channel_id)
        await postGuildSystemMessage({
            guild_id,
            channel_id,
            author: await (0, systemAccounts_1.getSystemAccount)("official"),
            type: schemas_1.MessageType.GUILD_INCIDENT_ALERT_MODE_ENABLED,
            content: pauseUntil,
        });
    return true;
}
async function logRaid(rule, source, guild_id, incident_id, text, user_id) {
    await (0, instanceAutomod_1.recordAutomodAction)({ user_id: user_id ?? null, rule, source, action: "log", text, guild_id, incident_id }).catch((e) => console.error("[Safety] couldn't log a raid", e));
}
async function dryRunRaid(rule, guild_id, text, user_id) {
    const { logRestrictionOnce } = await import("./spamGuard.js");
    if (!logRestrictionOnce(`dry-run:${rule}:${guild_id}`, ALERT_COOLDOWN))
        return;
    await (0, instanceAutomod_1.recordAutomodAction)({
        user_id: user_id ?? null,
        rule,
        source: rule === "join_raid" ? "guild_join" : rule === "dm_raid" ? "direct_message" : "message",
        action: "log",
        would_action: "raid_alert",
        text,
        guild_id,
    }).catch((e) => console.error("[Safety] couldn't log a raid dry run", e));
}
async function recordGuildJoin(guild_id, user_id, invite) {
    const safety = util_1.Config.get().guild.safety;
    const policy = (0, automodPolicy_1.rulePolicy)("joinRaid");
    if (!policy.enabled || policy.exemptGuildIds.includes(guild_id))
        return;
    const now = Date.now();
    const joiner = user_id
        ? await database_1.User.findOne({ where: { id: user_id }, select: { id: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true } }).catch(() => null)
        : null;
    if (joiner && (await (0, automodPolicy_1.exemptionFrom)("joinRaid", joiner, guild_id)))
        return;
    const created_at = user_id ? (0, automodPolicy_1.createdAtOf)(joiner ?? { id: user_id }) : now;
    const joins = [
        ...prune(joinLog.get(guild_id) ?? [], now - safety.raidJoinWindowSeconds * 1000, (entry) => entry.at),
        { at: now, user_id: user_id ?? "", created_at, invite: invite ?? null },
    ];
    joinLog.set(guild_id, joins);
    const fresh = joins.filter((entry) => now - entry.created_at < safety.raidNewAccountHours * HOUR);
    const viaInvite = invite ? joins.filter((entry) => entry.invite === invite) : [];
    const memberCount = (await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, member_count: true } }).catch(() => null))?.member_count ?? 0;
    const scale = joinThresholdScale(guild_id, now, safety.raidJoinWindowSeconds * 1000, memberCount, safety.raidJoinThreshold);
    const reached = (count, threshold) => threshold > 0 && count >= Math.ceil(threshold * scale);
    const reasons = [
        reached(joins.length, safety.raidJoinThreshold) ? "joins" : null,
        reached(fresh.length, safety.raidNewAccountJoinThreshold) ? "new_accounts" : null,
        reached(viaInvite.length, safety.raidInviteJoinThreshold) ? "invite" : null,
    ].filter((reason) => !!reason);
    const ongoing = activeJoinRaids.get(guild_id);
    if (!reasons.length) {
        if (ongoing && user_id && now - ongoing < ALERT_COOLDOWN)
            await (0, raidIncidents_1.recordIncident)({ guild_id, kind: "join_raid", user_ids: [user_id] });
        return;
    }
    if (policy.dryRun)
        return dryRunRaid("join_raid", guild_id, `${joins.length} joins in ${safety.raidJoinWindowSeconds}s, ${fresh.length} from new accounts${viaInvite.length ? `, ${viaInvite.length} through invite ${invite}` : ""}`);
    if (!ongoing || now - ongoing >= ALERT_COOLDOWN)
        activeJoinRaids.set(guild_id, now);
    const raiders = (reasons.includes("invite") ? viaInvite : reasons.includes("new_accounts") ? fresh : joins).map((entry) => entry.user_id).filter(Boolean);
    const incident = await (0, raidIncidents_1.recordIncident)({
        guild_id,
        kind: "join_raid",
        user_ids: raiders,
        invite_code: reasons.includes("invite") ? invite : null,
        details: { joins: joins.length, new_accounts: fresh.length, invite_joins: viaInvite.length, reasons, window_seconds: safety.raidJoinWindowSeconds },
    });
    const alerted = await flagIncident(guild_id, "raid_detected_at", { raid_type: "join_raid", join_attempts: String(joins.length) }, { key: "invites_disabled_until", minutes: safety.raidPauseInvitesMinutes });
    if (alerted)
        await logRaid("join_raid", "guild_join", guild_id, incident.id, `${joins.length} joins in ${safety.raidJoinWindowSeconds}s, ${fresh.length} from new accounts${viaInvite.length ? `, ${viaInvite.length} through invite ${invite}` : ""}`);
}
async function moderatesGuild(guild_id, user_id) {
    const permission = await (0, util_1.getPermission)(user_id, guild_id).catch(() => null);
    return !!permission && ["KICK_MEMBERS", "BAN_MEMBERS", "MODERATE_MEMBERS", "MANAGE_GUILD"].some((flag) => permission.has(flag));
}
async function recordGuildMemberDm(guild_ids, sender, recipient) {
    const { dmRaidThreshold, dmRaidWindowSeconds, dmRaidPauseDmsMinutes } = util_1.Config.get().guild.safety;
    const policy = (0, automodPolicy_1.rulePolicy)("dmRaid");
    if (!dmRaidThreshold || !policy.enabled)
        return;
    const now = Date.now();
    for (const guild_id of guild_ids) {
        if (policy.exemptGuildIds.includes(guild_id))
            continue;
        const entries = [...prune(dmLog.get(guild_id) ?? [], now - dmRaidWindowSeconds * 1000, (entry) => entry.at), { at: now, sender, recipient }];
        dmLog.set(guild_id, entries);
        const fromSender = new Set(entries.filter((entry) => entry.sender === sender).map((entry) => entry.recipient));
        if (fromSender.size < dmRaidThreshold)
            continue;
        if (await moderatesGuild(guild_id, sender))
            continue;
        const account = await database_1.User.findOne({
            where: { id: sender },
            select: { id: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true },
        }).catch(() => null);
        if (await (0, automodPolicy_1.exemptionFrom)("dmRaid", account ?? { id: sender }, guild_id))
            continue;
        if (policy.dryRun) {
            await dryRunRaid("dm_raid", guild_id, `${fromSender.size} members messaged in ${dmRaidWindowSeconds}s`, sender);
            continue;
        }
        await database_1.Member.update({ id: sender, guild_id }, { unusual_dm_activity_until: new Date(now + 24 * 60 * 60 * 1000) });
        await emitMemberUpdate(guild_id, sender).catch(() => undefined);
        const incident = await (0, raidIncidents_1.recordIncident)({ guild_id, kind: "dm_raid", user_ids: [sender], details: { dms_sent: fromSender.size } });
        const alerted = await flagIncident(guild_id, "dm_spam_detected_at", { raid_type: "dm_raid", dms_sent: String(fromSender.size) }, { key: "dms_disabled_until", minutes: dmRaidPauseDmsMinutes });
        if (alerted)
            await logRaid("dm_raid", "direct_message", guild_id, incident.id, `${fromSender.size} members messaged in ${dmRaidWindowSeconds}s`, sender);
    }
}
function mentionRaidActive(guild_id) {
    const until = mentionRaids.get(guild_id);
    if (until && until > Date.now())
        return true;
    mentionRaids.delete(guild_id);
    return false;
}
async function clearMentionRaid(guild_id, user_id) {
    mentionRaids.delete(guild_id);
    mentionLog.delete(guild_id);
    await (0, raidIncidents_1.endOpenIncidents)(guild_id, "mention_raid", user_id);
}
async function resolveGuildRaid(guild_id, user_id) {
    activeJoinRaids.delete(guild_id);
    joinLog.delete(guild_id);
    await (0, raidIncidents_1.endOpenIncidents)(guild_id, "join_raid", user_id);
    await (0, raidIncidents_1.endOpenIncidents)(guild_id, "dm_raid", user_id);
}
async function recordMentionSpam(guild_id, user_id) {
    const { mentionRaidThreshold, mentionRaidWindowSeconds } = util_1.Config.get().guild.safety;
    const policy = (0, automodPolicy_1.rulePolicy)("mentionRaid");
    if (!mentionRaidThreshold || !policy.enabled || policy.exemptGuildIds.includes(guild_id) || policy.exemptUserIds.includes(user_id))
        return;
    const now = Date.now();
    const entries = [...prune(mentionLog.get(guild_id) ?? [], now - mentionRaidWindowSeconds * 1000, (entry) => entry.at), { at: now, user_id }];
    mentionLog.set(guild_id, entries);
    if (mentionRaidActive(guild_id)) {
        await (0, raidIncidents_1.recordIncident)({ guild_id, kind: "mention_raid", user_ids: [user_id] });
        return;
    }
    const users = [...new Set(entries.map((entry) => entry.user_id))];
    if (users.length < mentionRaidThreshold)
        return;
    if (policy.dryRun)
        return dryRunRaid("mention_raid", guild_id, `${users.length} accounts sent mention spam in ${mentionRaidWindowSeconds}s`);
    const until = new Date(now + ALERT_COOLDOWN);
    const decision_id = util_1.Snowflake.generate();
    mentionRaids.set(guild_id, until.getTime());
    const incident = await (0, raidIncidents_1.recordIncident)({ guild_id, kind: "mention_raid", user_ids: users, details: { until: until.toISOString(), accounts: users.length } });
    await (0, util_1.emitEvent)({
        event: "AUTO_MODERATION_MENTION_RAID_DETECTION",
        guild_id,
        data: { guild_id, decision_id, suspicious_mention_activity_until: until.toISOString() },
    });
    const guild = await database_1.Guild.findOne({ where: { id: guild_id } });
    if (guild)
        await notify(guild, {
            notification_type: "mention_raid",
            decision_id,
            suspicious_mention_activity_until: until.toISOString(),
        });
    await logRaid("mention_raid", "message", guild_id, incident.id, `${users.length} accounts sent mention spam in ${mentionRaidWindowSeconds}s`);
}
async function restoreRaidState() {
    const since = new Date(Date.now() - ALERT_COOLDOWN);
    const incidents = await database_1.RaidIncident.find({
        where: { kind: (0, typeorm_1.In)(["mention_raid", "join_raid"]), ended_at: (0, typeorm_1.IsNull)(), last_event_at: (0, typeorm_1.MoreThan)(since) },
        select: { id: true, guild_id: true, kind: true, details: true, started_at: true },
    });
    for (const incident of incidents) {
        if (!incident.guild_id)
            continue;
        if (incident.kind === "join_raid")
            activeJoinRaids.set(incident.guild_id, new Date(incident.started_at).getTime());
        const until = new Date(String(incident.details?.until ?? "")).getTime();
        if (incident.kind === "mention_raid" && until > Date.now())
            mentionRaids.set(incident.guild_id, until);
    }
}
const BYPASSES_VERIFICATION = 1 << 2;
async function assertGuildVerification(guild_id, user_id, known = {}) {
    const known_guild = known.guild?.id === guild_id && known.guild.verification_level !== undefined ? known.guild : undefined;
    const known_member = known.user_id === user_id && known.member?.id === user_id && known.member.guild_id === guild_id && known.member.roles ? known.member : undefined;
    const guild = known_guild ??
        (await database_1.Guild.findOne({
            where: { id: guild_id },
            select: { id: true, owner_id: true, verification_level: true },
        }));
    const level = guild?.verification_level ?? 0;
    if (!guild || !level || guild.owner_id === user_id)
        return;
    const [user, member] = await Promise.all([
        database_1.User.findOne({
            where: { id: user_id },
            select: { id: true, bot: true, verified: true, phone: true, federated_instance: true, created_at: true, rights: true },
        }),
        known_member ??
            database_1.Member.findOne({
                where: { id: user_id, guild_id },
                relations: { roles: true },
                select: {
                    index: true,
                    id: true,
                    guild_id: true,
                    joined_at: true,
                    flags: true,
                    roles: { id: true },
                },
            }),
    ]);
    if (!user || user.bot || !member)
        return;
    if ((member.flags & BYPASSES_VERIFICATION) !== 0 || member.roles.some((role) => role.id !== guild_id))
        return;
    const config = util_1.Config.get().automod.verification;
    if (!config.enforce)
        return;
    const created = user.federated_instance && user.created_at ? new Date(user.created_at).getTime() : util_1.Snowflake.deconstruct(user.id).timestamp;
    const facts = { verified: !!user.verified, phone: !!user.phone, accountAgeMs: Date.now() - created, memberAgeMs: Date.now() - new Date(member.joined_at).getTime() };
    const shortfall = (0, GuildVerification_1.verificationShortfall)(level, facts, config.requirePhoneForHighest);
    if (!shortfall)
        return;
    if (await (0, automodPolicy_1.exemptionFrom)("verificationLevel", user, guild_id))
        return;
    const dryRun = (0, automodPolicy_1.rulePolicy)("verificationLevel").dryRun;
    const { logRestrictionOnce } = await import("./spamGuard.js");
    if (logRestrictionOnce(`verification:${guild_id}:${user_id}:${shortfall}`, HOUR))
        await (0, instanceAutomod_1.recordAutomodAction)({
            user_id,
            rule: "verification_level",
            term: `level ${level} needs ${shortfall.replace("_", " ")}`,
            source: "message",
            action: dryRun ? "log" : "block",
            would_action: dryRun ? "block" : null,
            guild_id,
        }).catch(() => undefined);
    if (dryRun)
        return;
    throw (0, RestrictionError_1.restrictionError)(403, { code: 50009, message: (0, GuildVerification_1.verificationMessage)(shortfall, facts), restriction: "GUILD_VERIFICATION_LEVEL", reason: shortfall });
}
async function applyExplicitContentFilter(message, channel, hasRoles, hashes = []) {
    const config = util_1.Config.get().automod.explicitContent;
    if (!config.enabled || !channel.guild_id || channel.nsfw || !message.attachments?.length)
        return 0;
    const guild = await database_1.Guild.findOne({ where: { id: channel.guild_id }, select: { id: true, explicit_content_filter: true } });
    if (!(0, GuildVerification_1.explicitFilterApplies)(guild?.explicit_content_filter, hasRoles))
        return 0;
    const author = message.author_id
        ? await database_1.User.findOne({ where: { id: message.author_id }, select: { id: true, bot: true, verified: true, rights: true, federated_instance: true, created_at: true } })
        : null;
    if (await (0, automodPolicy_1.exemptionFrom)("explicitContent", author, channel.guild_id))
        return 0;
    const dryRun = (0, automodPolicy_1.rulePolicy)("explicitContent").dryRun;
    let flagged = 0;
    const matched = [];
    for (const [index, attachment] of message.attachments.entries()) {
        const reason = (0, GuildVerification_1.explicitReason)({ ...attachment, hash: hashes[index] ?? null }, config);
        if (!reason)
            continue;
        if (!dryRun) {
            attachment.flags = (attachment.flags ?? 0) | schemas_1.AttachmentFlags.CONTAINS_EXPLICIT_MEDIA;
            flagged++;
        }
        if (reason !== "media")
            matched.push(`${attachment.filename ?? "file"} (${reason === "hash" ? "blocked file" : "explicit name"})`);
    }
    if (matched.length && message.author_id)
        await (0, instanceAutomod_1.recordAutomodAction)({
            user_id: message.author_id,
            rule: "explicit_content",
            term: matched.join(", ").slice(0, 200),
            source: "message",
            action: dryRun ? "log" : "flag",
            would_action: dryRun ? "flag" : null,
            guild_id: message.guild_id ?? channel.guild_id,
            channel_id: message.channel_id ?? null,
            message_id: message.id,
        }).catch(() => undefined);
    return flagged;
}
async function assertCanInteract(guild_id, user_id) {
    const member = await database_1.Member.findOne({
        where: { id: user_id, guild_id },
        select: {
            index: true,
            id: true,
            guild_id: true,
            communication_disabled_until: true,
            flags: true,
        },
    });
    if (!member)
        return;
    if (member.communication_disabled_until && new Date(member.communication_disabled_until).getTime() > Date.now())
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("ADD_REACTIONS");
    if ((member.flags & (128 | 256 | 1024)) !== 0)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("ADD_REACTIONS");
}
//# sourceMappingURL=safety.js.map