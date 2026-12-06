"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTOMOD_QUARANTINE_FLAGS = void 0;
exports.findHarmfulLink = findHarmfulLink;
exports.assertNoHarmfulLinks = assertNoHarmfulLinks;
exports.checkAutomod = checkAutomod;
exports.checkMemberProfile = checkMemberProfile;
exports.onGuildMemberJoin = onGuildMemberJoin;
exports.checkProfileAcrossGuilds = checkProfileAcrossGuilds;
exports.validateAutomodRule = validateAutomodRule;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const safety_1 = require("./safety");
const spamGuard_1 = require("./spamGuard");
const automodRegex_1 = require("./automodRegex");
exports.AUTOMOD_QUARANTINE_FLAGS = 128 | 256 | 1024;
const QUARANTINED_NAME = 128;
const MAX_TIMEOUT_SECONDS = 2419200;
const TRIGGERS = {
    [schemas_1.AutomodRuleTriggerType.KEYWORD]: {
        event: schemas_1.AutomodRuleEventType.MESSAGE_SEND,
        max: 6,
        actions: [schemas_1.AutomodRuleActionType.BLOCK_MESSAGE, schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE, schemas_1.AutomodRuleActionType.TIMEOUT_USER],
    },
    [schemas_1.AutomodRuleTriggerType.SPAM]: {
        event: schemas_1.AutomodRuleEventType.MESSAGE_SEND,
        max: 1,
        actions: [schemas_1.AutomodRuleActionType.BLOCK_MESSAGE, schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE],
    },
    [schemas_1.AutomodRuleTriggerType.KEYWORD_PRESET]: {
        event: schemas_1.AutomodRuleEventType.MESSAGE_SEND,
        max: 1,
        actions: [schemas_1.AutomodRuleActionType.BLOCK_MESSAGE, schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE],
    },
    [schemas_1.AutomodRuleTriggerType.MENTION_SPAM]: {
        event: schemas_1.AutomodRuleEventType.MESSAGE_SEND,
        max: 1,
        actions: [schemas_1.AutomodRuleActionType.BLOCK_MESSAGE, schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE, schemas_1.AutomodRuleActionType.TIMEOUT_USER],
    },
    [schemas_1.AutomodRuleTriggerType.USER_PROFILE]: {
        event: schemas_1.AutomodRuleEventType.GUILD_MEMBER_EVENT,
        max: 1,
        actions: [schemas_1.AutomodRuleActionType.QUARANTINE_USER, schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE],
    },
};
const PRESETS = {
    [schemas_1.AutomodKeywordPresetType.PROFANITY]: [
        "fuck*",
        "*fucker*",
        "*fucking*",
        "shit*",
        "bullshit",
        "bitch*",
        "cunt*",
        "asshole*",
        "bastard*",
        "dickhead*",
        "motherfuck*",
        "wanker*",
        "twat*",
        "piss off",
        "prick",
        "douche*",
        "jackass",
        "dumbass",
    ],
    [schemas_1.AutomodKeywordPresetType.SEXUAL_CONTENT]: [
        "porn*",
        "nudes",
        "send nudes",
        "hentai",
        "blowjob*",
        "handjob*",
        "cumshot*",
        "dildo*",
        "onlyfans",
        "xxx",
        "milf*",
        "orgasm*",
        "masturbat*",
        "jerk off",
        "nsfw pics",
        "sex chat",
        "sexting",
        "camgirl*",
    ],
    [schemas_1.AutomodKeywordPresetType.SLURS]: [
        "nigger*",
        "nigga*",
        "faggot*",
        "fag",
        "fags",
        "retard",
        "retards",
        "tranny*",
        "kike*",
        "spic",
        "spics",
        "chink*",
        "gook*",
        "wetback*",
        "raghead*",
        "towelhead*",
        "coon",
        "coons",
        "dyke*",
    ],
};
const HARMFUL_HOSTS = [
    /(^|\.)(dlscord|disc0rd|d1scord|discorcl|dicsord|discrod|disocrd|dscord|discordd|diiscord|discrd|discorb|discord-nitro|discordnitro|discord-gift|discordgift|discord-gifts|discordgifts|nitro-discord|discord-promo|discord-airdrop|discordapp-gift|discord-app\.gift)[a-z0-9-]*\.[a-z.]+$/,
    /(^|\.)(steamcommunlty|steamcommunitly|steamcommuniity|steamcomunity|steamcommnunity|stearncommunity|steancommunity|steamcommunity-[a-z0-9-]+|steam-community|steamconmunity|steamcommuntiy)\.[a-z.]+$/,
    /(^|\.)(free-?nitro|nitro-?free|gift-?nitro|nitro-?gift|nitrogift|giftnitro)[a-z0-9-]*\.[a-z.]+$/,
];
const SCAM_PHRASES = [/free\s+(discord\s+)?nitro/i, /nitro\s+(for\s+)?free/i, /steam\s+(gift|giveaway).*https?:\/\//i, /airdrop.*https?:\/\//i];
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const keywordRegex = (keyword) => {
    const prefix = keyword.startsWith("*");
    const suffix = keyword.endsWith("*") && keyword.length > 1;
    const core = escapeRegex(keyword.replace(/^\*/, "").replace(/\*$/, "").trim());
    if (!core)
        return null;
    return new RegExp(`${prefix ? "[\\p{L}\\p{N}_]*" : "(?<![\\p{L}\\p{N}_])"}${core}${suffix ? "[\\p{L}\\p{N}_]*" : "(?![\\p{L}\\p{N}_])"}`, "iu");
};
async function matchKeywords(content, keywords, patterns, allowList) {
    const allowed = allowList.map((x) => x.toLowerCase());
    const allowedMatch = (found) => allowed.some((entry) => (keywordRegex(entry)?.test(found) ?? false) || entry === found.toLowerCase());
    for (const keyword of keywords) {
        const regex = keywordRegex(keyword);
        const found = regex ? content.match(regex) : null;
        if (found && !allowedMatch(found[0]))
            return { keyword, content: found[0] };
    }
    const found = (await (0, automodRegex_1.matchRegexPatternsWithTimeout)(content, patterns))?.find((entry) => !allowedMatch(entry.match));
    return found ? { keyword: found.pattern, content: found.match } : null;
}
const countMentions = (content) => new Set([...content.matchAll(/<@[!&]?(\d+)>/g)].map((x) => x[0].replace("!", ""))).size;
const linkHosts = (content) => [...content.matchAll(/https?:\/\/(?:[^\s/@<>]+@)?([^\s/:?#<>]+)/gi)].map((x) => x[1].toLowerCase().replace(/\.$/, "")).filter((host) => host.includes("."));
function findHarmfulLink(content) {
    const extra = util_1.Config.get().guild.safety.harmfulLinkDomains.map((domain) => domain.toLowerCase().replace(/^\*\./, ""));
    return linkHosts(content).find((host) => HARMFUL_HOSTS.some((regex) => regex.test(host)) || extra.some((domain) => host === domain || host.endsWith(`.${domain}`))) ?? null;
}
function assertNoHarmfulLinks(content) {
    if (!content || !findHarmfulLink(content))
        return;
    throw new util_1.ApiError("Your message could not be delivered because it contains a link that has been flagged as harmful.", 200000, 400);
}
function looksLikeSpam(content, opts) {
    if (SCAM_PHRASES.some((regex) => regex.test(content)))
        return true;
    const normalized = content.trim();
    if (normalized.length < 10 && !linkHosts(normalized).length)
        return false;
    return spamGuard_1.spamDetector.recentSameContent(opts.user_id, opts.guild_id, normalized, 60_000, Date.now(), opts.message_id) >= 2;
}
const exempt = (rule, channels, roles) => rule.exempt_channels?.some((id) => channels.includes(id)) || rule.exempt_roles?.some((id) => roles.includes(id));
async function checkAutomod(opts) {
    const content = opts.content ?? "";
    if (!content)
        return;
    if (opts.permission?.has("ADMINISTRATOR") || opts.permission?.has("MANAGE_GUILD"))
        return;
    const rules = await database_1.AutomodRule.find({
        where: {
            guild_id: opts.guild_id,
            enabled: true,
            event_type: schemas_1.AutomodRuleEventType.MESSAGE_SEND,
        },
        order: { position: "ASC" },
    });
    const cached = opts.permission?.cache;
    const member = cached?.user_id === opts.user_id && cached.member?.id === opts.user_id && cached.member.guild_id === opts.guild_id && cached.member.roles
        ? cached.member
        : await database_1.Member.findOne({
            where: { id: opts.user_id, guild_id: opts.guild_id },
            relations: { roles: true },
        });
    if ((0, safety_1.mentionRaidActive)(opts.guild_id) &&
        member &&
        Date.now() - new Date(member.joined_at).getTime() < 60 * 60 * 1000 &&
        (countMentions(content) || /@(everyone|here)/.test(content)))
        throw new util_1.ApiError("Mentions from new members are paused while this server is dealing with suspicious activity.", 200000, 400);
    if (!rules.length)
        return;
    const roles = member?.roles?.map((x) => x.id) ?? [];
    const parent = opts.channel.parent_id
        ? await database_1.Channel.findOne({
            where: { id: opts.channel.parent_id },
            select: { id: true, parent_id: true },
        })
        : null;
    const channels = [opts.channel.id, opts.channel.parent_id, parent?.parent_id].filter(Boolean);
    const matches = [];
    for (const rule of rules) {
        if (exempt(rule, channels, roles))
            continue;
        if (rule.trigger_type === schemas_1.AutomodRuleTriggerType.KEYWORD) {
            const metadata = (rule.trigger_metadata ?? {});
            const found = await matchKeywords(content, metadata.keyword_filter ?? [], metadata.regex_patterns ?? [], metadata.allow_list ?? []);
            if (found)
                matches.push({ rule, ...found });
        }
        else if (rule.trigger_type === schemas_1.AutomodRuleTriggerType.KEYWORD_PRESET) {
            const metadata = (rule.trigger_metadata ?? {});
            const found = await matchKeywords(content, (metadata.presets ?? []).flatMap((preset) => PRESETS[preset] ?? []), [], metadata.allow_list ?? []);
            if (found)
                matches.push({ rule, ...found });
        }
        else if (rule.trigger_type === schemas_1.AutomodRuleTriggerType.MENTION_SPAM) {
            const metadata = rule.trigger_metadata;
            if (metadata?.mention_total_limit && countMentions(content) > metadata.mention_total_limit) {
                matches.push({ rule, keyword: null, content: null });
                if (metadata.mention_raid_protection_enabled)
                    await (0, safety_1.recordMentionSpam)(opts.guild_id, opts.user_id).catch((e) => console.error("[AutoMod] mention raid check failed", e));
            }
        }
        else if (rule.trigger_type === schemas_1.AutomodRuleTriggerType.SPAM && !opts.title) {
            if (looksLikeSpam(content, opts))
                matches.push({ rule, keyword: null, content: null });
        }
    }
    if (!matches.length)
        return;
    const blocking = matches.find((match) => match.rule.actions.some((action) => action.type === schemas_1.AutomodRuleActionType.BLOCK_MESSAGE));
    const customMessage = blocking
        ? blocking.rule.actions.find((action) => action.type === schemas_1.AutomodRuleActionType.BLOCK_MESSAGE && action.metadata?.custom_message)?.metadata
        : undefined;
    for (const match of matches)
        await executeActions(match, { ...opts, content }, !!blocking, member);
    if (blocking)
        throw new util_1.ApiError(customMessage?.custom_message ||
            (opts.title
                ? "Your post could not be created because its title contains content blocked by this server."
                : "Your message could not be delivered because it contains content blocked by this server."), opts.title ? 200001 : 200000, 400);
}
async function executeActions(match, opts, blocked, member) {
    const actions = match.rule.actions;
    const timeout = actions.find((action) => action.type === schemas_1.AutomodRuleActionType.TIMEOUT_USER)?.metadata;
    const decision_id = util_1.Snowflake.generate();
    const auditOptions = {
        channel_id: opts.channel.id,
        auto_moderation_rule_name: match.rule.name,
        auto_moderation_rule_trigger_type: String(match.rule.trigger_type),
    };
    let alert_system_message_id;
    for (const action of actions) {
        if (action.type === schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE && action.metadata?.channel_id) {
            const alert = await sendAlert(match, action.metadata.channel_id, {
                guild_id: opts.guild_id,
                user_id: opts.user_id,
                fields: {
                    channel_id: opts.channel.id,
                    decision_id,
                    decision_outcome: blocked ? "blocked" : "flagged",
                    ...(!blocked && opts.message_id ? { flagged_message_id: opts.message_id } : {}),
                    ...(timeout?.duration_seconds && member ? { timeout_duration: String(timeout.duration_seconds) } : {}),
                },
                content: opts.content,
            }).catch((e) => console.error("[AutoMod] alert failed", e));
            if (alert)
                alert_system_message_id = alert.id;
            await database_1.AuditLog.log({
                guild_id: opts.guild_id,
                user_id: opts.user_id,
                action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_FLAG_TO_CHANNEL,
                target_id: opts.user_id,
                options: auditOptions,
            });
        }
        if (action.type === schemas_1.AutomodRuleActionType.TIMEOUT_USER && member && action.metadata?.duration_seconds) {
            await timeoutMember(member, action.metadata.duration_seconds).catch((e) => console.error("[AutoMod] timeout failed", e));
            await database_1.AuditLog.log({
                guild_id: opts.guild_id,
                user_id: opts.user_id,
                action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_USER_COMMUNICATION_DISABLE,
                target_id: opts.user_id,
                options: auditOptions,
            });
        }
        if (action.type === schemas_1.AutomodRuleActionType.BLOCK_MESSAGE)
            await database_1.AuditLog.log({
                guild_id: opts.guild_id,
                user_id: opts.user_id,
                action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_BLOCK_MESSAGE,
                target_id: opts.user_id,
                options: auditOptions,
            });
    }
    for (const action of actions)
        await (0, util_1.emitEvent)({
            event: "AUTO_MODERATION_ACTION_EXECUTION",
            guild_id: opts.guild_id,
            data: {
                guild_id: opts.guild_id,
                action: { type: action.type, metadata: action.metadata ?? {} },
                rule_id: match.rule.id,
                rule_trigger_type: match.rule.trigger_type,
                user_id: opts.user_id,
                channel_id: opts.channel.id,
                ...(!blocked && opts.message_id ? { message_id: opts.message_id } : {}),
                ...(alert_system_message_id ? { alert_system_message_id } : {}),
                content: opts.content,
                matched_keyword: match.keyword,
                matched_content: match.content,
            },
        });
}
async function sendAlert(match, channel_id, opts) {
    const author = await database_1.User.findOneOrFail({ where: { id: opts.user_id } });
    const fields = [
        { name: "rule_name", value: match.rule.name, inline: false },
        ...Object.entries(opts.fields).map(([name, value]) => ({ name, value, inline: false })),
        ...(match.keyword ? [{ name: "keyword", value: match.keyword, inline: false }] : []),
        ...(match.content ? [{ name: "keyword_matched_content", value: match.content, inline: false }] : []),
    ];
    return (0, safety_1.postGuildSystemMessage)({
        guild_id: opts.guild_id,
        channel_id,
        author,
        type: schemas_1.MessageType.AUTO_MODERATION_ACTION,
        embeds: [{ type: schemas_1.EmbedType.auto_moderation_message, description: opts.content, fields }],
    });
}
async function timeoutMember(member, seconds) {
    const until = new Date(Date.now() + Math.min(seconds, MAX_TIMEOUT_SECONDS) * 1000);
    await database_1.Member.update({ id: member.id, guild_id: member.guild_id }, { communication_disabled_until: until });
    await database_1.VoiceChannels.move(member.guild_id, member.id, null).catch(() => undefined);
    await (0, safety_1.emitMemberUpdate)(member.guild_id, member.id);
}
async function checkMemberProfile(guild_id, user_id, event) {
    const member = await database_1.Member.findOne({
        where: { id: user_id, guild_id },
        relations: { user: true, roles: true },
    });
    if (!member?.user)
        return;
    const rules = await database_1.AutomodRule.find({
        where: {
            guild_id,
            enabled: true,
            trigger_type: schemas_1.AutomodRuleTriggerType.USER_PROFILE,
            event_type: schemas_1.AutomodRuleEventType.GUILD_MEMBER_EVENT,
        },
        order: { position: "ASC" },
    });
    const roles = member.roles.map((role) => role.id);
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
        select: { id: true, owner_id: true },
    });
    const elevated = (util_1.Permissions.rolePermission(member.roles) & (util_1.Permissions.FLAGS.ADMINISTRATOR | util_1.Permissions.FLAGS.MANAGE_GUILD)) !== 0n;
    if (guild?.owner_id === user_id || elevated)
        rules.length = 0;
    const names = Object.entries({
        nickname: member.nick,
        display_name: member.user.global_name,
        username: member.user.username,
    }).filter((entry) => !!entry[1]);
    let field = "username";
    let match = null;
    for (const rule of rules) {
        if (exempt(rule, [], roles))
            continue;
        const metadata = (rule.trigger_metadata ?? {});
        for (const [kind, name] of names) {
            const found = await matchKeywords(name, metadata.keyword_filter ?? [], metadata.regex_patterns ?? [], metadata.allow_list ?? []);
            if (found) {
                match = { rule, ...found };
                field = kind;
                break;
            }
        }
        if (match)
            break;
    }
    const quarantine = !!match && match.rule.actions.some((action) => action.type === schemas_1.AutomodRuleActionType.QUARANTINE_USER);
    const flagged = (member.flags & QUARANTINED_NAME) !== 0;
    if (quarantine !== flagged) {
        await database_1.Member.update({ id: user_id, guild_id }, { flags: quarantine ? member.flags | QUARANTINED_NAME : member.flags & ~QUARANTINED_NAME });
        await (0, safety_1.emitMemberUpdate)(guild_id, user_id);
    }
    if (!match)
        return;
    const decision_id = util_1.Snowflake.generate();
    let alert_system_message_id;
    const actions = match.rule.actions;
    for (const action of actions) {
        if (action.type === schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE && action.metadata?.channel_id) {
            const alert = await sendAlert(match, action.metadata.channel_id, {
                guild_id,
                user_id,
                fields: {
                    decision_id,
                    quarantine_event: event,
                    ...(quarantine ? { quarantine_user: field, quarantine_user_action: "quarantine_user" } : {}),
                },
                content: names.find(([kind]) => kind === field)?.[1] ?? "",
            }).catch((e) => console.error("[AutoMod] alert failed", e));
            if (alert)
                alert_system_message_id = alert.id;
        }
        if (action.type === schemas_1.AutomodRuleActionType.QUARANTINE_USER && !flagged)
            await database_1.AuditLog.log({
                guild_id,
                user_id,
                action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_QUARANTINE_USER,
                target_id: user_id,
                options: {
                    auto_moderation_rule_name: match.rule.name,
                    auto_moderation_rule_trigger_type: String(match.rule.trigger_type),
                },
            });
    }
    for (const action of actions)
        await (0, util_1.emitEvent)({
            event: "AUTO_MODERATION_ACTION_EXECUTION",
            guild_id,
            data: {
                guild_id,
                action: { type: action.type, metadata: action.metadata ?? {} },
                rule_id: match.rule.id,
                rule_trigger_type: match.rule.trigger_type,
                user_id,
                ...(alert_system_message_id ? { alert_system_message_id } : {}),
                content: "",
                matched_keyword: match.keyword,
                matched_content: match.content,
            },
        });
}
async function onGuildMemberJoin(guild_id, user_id, invite) {
    await (0, safety_1.recordGuildJoin)(guild_id, user_id, invite).catch((e) => console.error("[Safety] raid check failed", e));
    await checkMemberProfile(guild_id, user_id, "guild_join").catch((e) => console.error("[AutoMod] profile check failed", e));
}
async function checkProfileAcrossGuilds(user_id) {
    const guilds = await database_1.AutomodRule.find({
        where: {
            enabled: true,
            trigger_type: schemas_1.AutomodRuleTriggerType.USER_PROFILE,
            guild_id: (0, typeorm_1.In)((await database_1.Member.find({ where: { id: user_id }, select: { guild_id: true } })).map((m) => m.guild_id)),
        },
        select: { guild_id: true },
    });
    const flagged = await database_1.Member.find({
        where: { id: user_id },
        select: { guild_id: true, flags: true },
    });
    const ids = new Set([...guilds.map((rule) => rule.guild_id), ...flagged.filter((m) => (m.flags & QUARANTINED_NAME) !== 0).map((m) => m.guild_id)]);
    for (const guild_id of ids)
        await checkMemberProfile(guild_id, user_id, "username_update").catch((e) => console.error("[AutoMod] profile check failed", e));
}
async function validateAutomodRule(guild_id, body, existing) {
    const errors = {};
    const fail = (path, code, message) => {
        let node = errors;
        for (const key of path.slice(0, -1))
            node = (node[key] ??= {});
        const leaf = (node[path[path.length - 1]] ??= {});
        (leaf._errors ??= []).push({ code, message });
    };
    const trigger_type = (existing?.trigger_type ?? body.trigger_type);
    const config = TRIGGERS[trigger_type];
    if (existing && body.trigger_type != null && body.trigger_type !== existing.trigger_type)
        fail(["trigger_type"], "AUTO_MODERATION_INVALID_TRIGGER_TYPE", "Trigger type cannot be changed.");
    if (!config)
        fail(["trigger_type"], "AUTO_MODERATION_INVALID_TRIGGER_TYPE", "Invalid trigger type.");
    const name = (body.name ?? existing?.name ?? "").trim();
    if (!name || name.length > 100)
        fail(["name"], "BASE_TYPE_BAD_LENGTH", "Must be between 1 and 100 in length.");
    const event_type = body.event_type ?? existing?.event_type ?? config?.event;
    if (config && event_type !== config.event)
        fail(["event_type"], "AUTO_MODERATION_INVALID_EVENT_TYPE", "Invalid event type for this trigger type.");
    const strings = (value) => (Array.isArray(value) ? value.filter((x) => typeof x === "string") : []);
    const metadataIn = (body.trigger_metadata !== undefined ? body.trigger_metadata : existing?.trigger_metadata) ?? {};
    let trigger_metadata = {};
    if (trigger_type === schemas_1.AutomodRuleTriggerType.KEYWORD || trigger_type === schemas_1.AutomodRuleTriggerType.USER_PROFILE) {
        const keyword_filter = strings(metadataIn.keyword_filter)
            .map((x) => x.trim())
            .filter(Boolean);
        const regex_patterns = strings(metadataIn.regex_patterns).filter(Boolean);
        const allow_list = strings(metadataIn.allow_list)
            .map((x) => x.trim())
            .filter(Boolean);
        if (keyword_filter.length > 1000)
            fail(["trigger_metadata", "keyword_filter"], "BASE_TYPE_MAX_LENGTH", "Must be 1000 or fewer in length.");
        keyword_filter.forEach((keyword, i) => keyword.length > 60 && fail(["trigger_metadata", "keyword_filter", String(i)], "BASE_TYPE_MAX_LENGTH", "Must be 60 or fewer in length."));
        if (regex_patterns.length > 10)
            fail(["trigger_metadata", "regex_patterns"], "BASE_TYPE_MAX_LENGTH", "Must be 10 or fewer in length.");
        regex_patterns.forEach((pattern, i) => {
            if (pattern.length > 260)
                return fail(["trigger_metadata", "regex_patterns", String(i)], "BASE_TYPE_MAX_LENGTH", "Must be 260 or fewer in length.");
            try {
                new RegExp(pattern, "iu");
            }
            catch (e) {
                fail(["trigger_metadata", "regex_patterns", String(i)], "GENERIC_REGEX_ERROR", e instanceof Error ? e.message : "Invalid regex.");
            }
        });
        if (allow_list.length > 100)
            fail(["trigger_metadata", "allow_list"], "BASE_TYPE_MAX_LENGTH", "Must be 100 or fewer in length.");
        allow_list.forEach((keyword, i) => keyword.length > 60 && fail(["trigger_metadata", "allow_list", String(i)], "BASE_TYPE_MAX_LENGTH", "Must be 60 or fewer in length."));
        trigger_metadata = { keyword_filter, regex_patterns, allow_list };
    }
    else if (trigger_type === schemas_1.AutomodRuleTriggerType.KEYWORD_PRESET) {
        const presets = metadataIn.presets?.filter((x) => [1, 2, 3].includes(x)) ?? [];
        const allow_list = strings(metadataIn.allow_list)
            .map((x) => x.trim())
            .filter(Boolean);
        if (allow_list.length > 1000)
            fail(["trigger_metadata", "allow_list"], "BASE_TYPE_MAX_LENGTH", "Must be 1000 or fewer in length.");
        allow_list.forEach((keyword, i) => keyword.length > 60 && fail(["trigger_metadata", "allow_list", String(i)], "BASE_TYPE_MAX_LENGTH", "Must be 60 or fewer in length."));
        trigger_metadata = { presets: [...new Set(presets)], allow_list };
    }
    else if (trigger_type === schemas_1.AutomodRuleTriggerType.MENTION_SPAM) {
        const limit = Number(metadataIn.mention_total_limit ?? 20);
        if (!Number.isInteger(limit) || limit < 1 || limit > 50)
            fail(["trigger_metadata", "mention_total_limit"], "NUMBER_TYPE_MAX", "Must be between 1 and 50.");
        trigger_metadata = {
            mention_total_limit: limit,
            mention_raid_protection_enabled: !!metadataIn.mention_raid_protection_enabled,
        };
    }
    const actionsIn = body.actions ?? existing?.actions ?? [];
    if (!Array.isArray(actionsIn) || !actionsIn.length)
        fail(["actions"], "BASE_TYPE_MIN_LENGTH", "Must be 1 or more in length.");
    const actions = [];
    const alertChannels = (Array.isArray(actionsIn) ? actionsIn : [])
        .filter((action) => action?.type === schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE)
        .map((action) => String(action.metadata?.channel_id ?? ""));
    const validChannels = new Set(alertChannels.length
        ? (await database_1.Channel.find({
            where: { guild_id, id: (0, typeorm_1.In)(alertChannels.filter((id) => /^\d{1,20}$/.test(id))) },
            select: { id: true, type: true },
        }))
            .filter((channel) => [schemas_1.ChannelType.GUILD_TEXT, schemas_1.ChannelType.GUILD_NEWS].includes(channel.type))
            .map((channel) => channel.id)
        : []);
    (Array.isArray(actionsIn) ? actionsIn : []).forEach((action, i) => {
        const type = action?.type;
        if (!config?.actions.includes(type))
            return fail(["actions", String(i), "type"], "AUTO_MODERATION_INVALID_ACTION_TYPE", "Invalid action type for this trigger type.");
        const metadata = action.metadata ?? {};
        if (type === schemas_1.AutomodRuleActionType.BLOCK_MESSAGE) {
            const custom_message = typeof metadata.custom_message === "string" ? metadata.custom_message.trim() : "";
            if (custom_message.length > 150)
                fail(["actions", String(i), "metadata", "custom_message"], "BASE_TYPE_MAX_LENGTH", "Must be 150 or fewer in length.");
            actions.push({ type, metadata: custom_message ? { custom_message } : {} });
        }
        else if (type === schemas_1.AutomodRuleActionType.SEND_ALERT_MESSAGE) {
            const channel_id = String(metadata.channel_id ?? "");
            if (!validChannels.has(channel_id))
                fail(["actions", String(i), "metadata", "channel_id"], "AUTO_MODERATION_INVALID_CHANNEL", "Invalid alert channel.");
            actions.push({ type, metadata: { channel_id } });
        }
        else if (type === schemas_1.AutomodRuleActionType.TIMEOUT_USER) {
            const duration_seconds = Number(metadata.duration_seconds);
            if (!Number.isInteger(duration_seconds) || duration_seconds < 1 || duration_seconds > MAX_TIMEOUT_SECONDS)
                fail(["actions", String(i), "metadata", "duration_seconds"], "NUMBER_TYPE_MAX", "Must be between 1 and 2419200.");
            actions.push({ type, metadata: { duration_seconds } });
        }
        else
            actions.push({ type, metadata: {} });
    });
    const exempt_roles = [...new Set(strings(body.exempt_roles ?? existing?.exempt_roles))];
    const exempt_channels = [...new Set(strings(body.exempt_channels ?? existing?.exempt_channels))];
    if (exempt_roles.length > 20)
        fail(["exempt_roles"], "BASE_TYPE_MAX_LENGTH", "Must be 20 or fewer in length.");
    if (exempt_channels.length > 50)
        fail(["exempt_channels"], "BASE_TYPE_MAX_LENGTH", "Must be 50 or fewer in length.");
    for (const [key, ids] of [
        ["exempt_roles", exempt_roles],
        ["exempt_channels", exempt_channels],
    ])
        ids.forEach((id, i) => !/^\d{1,20}$/.test(id) && fail([key, String(i)], "NUMBER_TYPE_COERCE", `Value "${id.slice(0, 20)}" is not snowflake.`));
    if (!existing && config) {
        const count = await database_1.AutomodRule.count({ where: { guild_id, trigger_type } });
        if (count >= config.max)
            fail(["trigger_type"], "AUTO_MODERATION_MAX_RULES_OF_TYPE_EXCEEDED", `Maximum number of rules of this type reached (${config.max}).`);
    }
    if (Object.keys(errors).length)
        throw new util_1.FieldError(50035, "Invalid Form Body", errors);
    return {
        name,
        event_type: event_type,
        trigger_type,
        trigger_metadata: trigger_metadata,
        actions,
        enabled: body.enabled ?? existing?.enabled ?? false,
        exempt_roles,
        exempt_channels,
    };
}
//# sourceMappingURL=automod.js.map