"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpamDetector = exports.countLinks = exports.hasInviteLink = exports.hasEveryoneMention = exports.countSpamMentions = exports.strongerSpamAction = exports.SPAM_ACTION_ORDER = exports.SPAM_RULES = void 0;
exports.escalateSpamAction = escalateSpamAction;
exports.withoutIgnoredLinks = withoutIgnoredLinks;
exports.spamFingerprint = spamFingerprint;
exports.SPAM_RULES = ["everyone_spam", "mention_spam", "flood", "duplicate", "link_spam", "new_account_burst", "duplicate_attachment", "dm_spam", "scam_link"];
exports.SPAM_ACTION_ORDER = ["log", "delete", "timeout", "hold", "suspend", "disable"];
const strongerSpamAction = (a, b) => (exports.SPAM_ACTION_ORDER.indexOf(a) >= exports.SPAM_ACTION_ORDER.indexOf(b) ? a : b);
exports.strongerSpamAction = strongerSpamAction;
function escalateSpamAction(action) {
    if (action === "disable" || action === "suspend")
        return action;
    if (action === "timeout" || action === "hold")
        return "suspend";
    return exports.SPAM_ACTION_ORDER[exports.SPAM_ACTION_ORDER.indexOf(action) + 1];
}
const DAY = 24 * 60 * 60 * 1000;
const MAX_USER_ENTRIES = 500;
const MAX_CONTENT_ENTRIES = 1000;
const SWEEP_EVERY = 60_000;
const HOUR = 60 * 60 * 1000;
const LINK = /https?:\/\/(?:[^\s/@<>]+@)?([^\s/:?#<>]+)[^\s<>]*/gi;
const INVITE = /(?:discord(?:app)?\.com\/invite|discord\.gg|\/invite)\/[\w-]{2,}/i;
const EVERYONE = /(?<![\p{L}\p{N}_.+-])@(?:everyone|here)(?![\p{L}\p{N}_])/u;
const CODE = /```[\s\S]*?```|`[^`\n]*`/g;
const withoutCode = (content) => content.replace(CODE, " ");
const countSpamMentions = (content) => new Set([...withoutCode(content).matchAll(/<@(?:!|&)?(\d+)>/g)].map((match) => match[0].replace("!", ""))).size;
exports.countSpamMentions = countSpamMentions;
const hasEveryoneMention = (content) => EVERYONE.test(withoutCode(content));
exports.hasEveryoneMention = hasEveryoneMention;
const hasInviteLink = (content) => INVITE.test(content);
exports.hasInviteLink = hasInviteLink;
const countLinks = (content) => [...content.matchAll(LINK)].length;
exports.countLinks = countLinks;
const linkHost = (host) => host
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.$/, "");
function withoutIgnoredLinks(content, ignored = []) {
    if (!ignored.length)
        return content;
    const hosts = ignored.map(linkHost);
    return content.replace(LINK, (link, host) => {
        const name = linkHost(host);
        return !INVITE.test(link) && hosts.some((entry) => name === entry || name.endsWith(`.${entry}`)) ? " " : link;
    });
}
function spamFingerprint(content) {
    const source = (content ?? "").normalize("NFKC").toLowerCase();
    const bare = !/\p{L}/u.test(source.replace(LINK, " ").replace(/<a?:\w+:\d+>|<(?:@[!&]?|#)\d+>|@(?:everyone|here)/g, " "));
    const text = source
        .replace(/\p{Cf}/gu, "")
        .replace(/<a?:(\w+):\d+>/g, " $1 ")
        .replace(/<(?:@[!&]?|#)\d+>/g, " ")
        .replace(/@(?:everyone|here)/g, " ")
        .replace(LINK, (link, host) => ` ${linkHost(host)}${bare ? link.slice(link.indexOf(host) + host.length).split("#")[0] : ""} `)
        .replace(/\p{N}+/gu, " ")
        .replace(/[^\p{L}.]+/gu, " ")
        .replace(/\.(?=\s|$)|(?<=\s|^)\./g, " ")
        .replace(/(?<![\p{L}.])\p{L}(?: \p{L}){2,}(?![\p{L}.])/gu, (letters) => letters.replace(/ /g, ""))
        .replace(/(.)\1{2,}/gu, "$1$1")
        .replace(/\s+/g, " ")
        .trim();
    const words = [...new Set(text.split(" ").filter((word) => word.length >= 3))].sort();
    return { exact: text, loose: words.length >= 3 ? words.join(" ") : "" };
}
const looksCoordinated = (group, plain) => !plain || new Set(group.messages.map((message) => message.channel_id)).size > 1 || group.messages.length > group.users.length;
class SpamDetector {
    users = new Map();
    contents = new Map();
    contacts = new Map();
    cooldowns = new Map();
    lastSweep = 0;
    reset() {
        this.users.clear();
        this.contents.clear();
        this.contacts.clear();
        this.cooldowns.clear();
    }
    get size() {
        return { users: this.users.size, contents: this.contents.size, contacts: this.contacts.size, cooldowns: this.cooldowns.size };
    }
    hasContact(user_id, kind, target_id) {
        return (this.contacts.get(user_id) ?? []).some((entry) => entry.kind === kind && entry.target_id === target_id);
    }
    recentContacts(user_id, kind, windowMs, now = Date.now()) {
        return new Set((this.contacts.get(user_id) ?? []).filter((entry) => entry.kind === kind && entry.at >= now - windowMs).map((entry) => entry.target_id)).size;
    }
    contact(input, config) {
        const now = input.at ?? Date.now();
        this.sweep(now, config);
        const dms = config.dms;
        const entries = (this.contacts.get(input.user_id) ?? []).filter((entry) => entry.at >= now - Math.max(dms.windowSeconds * 1000, HOUR));
        if (!entries.some((entry) => entry.kind === input.kind && entry.target_id === input.target_id))
            entries.push({ at: now, target_id: input.target_id, kind: input.kind });
        if (entries.length > MAX_USER_ENTRIES)
            entries.splice(0, entries.length - MAX_USER_ENTRIES);
        this.contacts.set(input.user_id, entries);
        const age = now - input.accountCreatedAt;
        if (!dms.enabled || (dms.exemptAccountAgeDays > 0 && age >= dms.exemptAccountAgeDays * DAY))
            return [];
        const limit = input.kind === "dm" ? dms.openLimit : dms.friendRequestLimit;
        const targets = this.recentContacts(input.user_id, input.kind, dms.windowSeconds * 1000, now);
        if (limit <= 0 || targets < limit)
            return [];
        return [this.hit("dm_spam", dms.action, [input.user_id], [], input.kind === "dm" ? { dm_opens: targets } : { friend_requests: targets }, now, dms.windowSeconds)];
    }
    recentSameContent(user_id, guild_id, content, windowMs, now = Date.now(), except) {
        const { exact } = spamFingerprint(content);
        if (!exact)
            return 0;
        return (this.users.get(user_id) ?? []).filter((entry) => entry.id !== except && !entry.edit && entry.at >= now - windowMs && (entry.guild_id ?? null) === (guild_id ?? null) && entry.exact === exact).length;
    }
    forget(user_id) {
        this.users.delete(user_id);
    }
    inspect(input, config) {
        const now = input.at ?? Date.now();
        this.sweep(now, config);
        const content = withoutIgnoredLinks(input.content ?? "", input.ignoredLinkHosts);
        const age = now - input.accountCreatedAt;
        const exempt = (days) => days > 0 && age >= days * DAY;
        const { exact, loose } = spamFingerprint(content);
        const link = (0, exports.countLinks)(content) > 0;
        const entry = {
            id: input.id,
            user_id: input.user_id,
            channel_id: input.channel_id,
            guild_id: input.guild_id ?? null,
            at: now,
            edit: !!input.edit,
            everyone: !input.dm && (0, exports.hasEveryoneMention)(content) ? (input.canMentionEveryone ? 2 : 1) : 0,
            mentions: (0, exports.countSpamMentions)(content),
            link,
            invite: (0, exports.hasInviteLink)(content),
            exact,
            loose,
            substantial: link || exact.length > 0,
            dm: input.dm,
            knownRecipient: !!input.knownRecipient,
            attachments: [...new Set(input.attachments ?? [])],
        };
        const horizon = now - this.horizon(config);
        const entries = (this.users.get(input.user_id) ?? []).filter((item) => item.at >= horizon);
        entries.push(entry);
        if (entries.length > MAX_USER_ENTRIES)
            entries.splice(0, entries.length - MAX_USER_ENTRIES);
        this.users.set(input.user_id, entries);
        const within = (seconds) => entries.filter((item) => item.at >= now - seconds * 1000);
        const posts = (seconds) => within(seconds).filter((item) => !item.edit);
        const hits = [];
        const own = (list) => list.map(({ id, user_id, channel_id, guild_id }) => ({ id, user_id, channel_id, guild_id }));
        const everyone = config.everyone;
        if (everyone.enabled && entry.everyone && !exempt(everyone.exemptAccountAgeDays)) {
            if (entry.everyone === 1) {
                const attempts = within(everyone.windowSeconds).filter((item) => item.everyone === 1);
                if (attempts.length >= everyone.unpermittedLimit)
                    hits.push(this.hit("everyone_spam", everyone.action, [input.user_id], own(attempts), { attempts: attempts.length, permitted: 0 }, now, everyone.windowSeconds));
            }
            else if (!input.moderator) {
                const pings = within(everyone.windowSeconds).filter((item) => item.everyone === 2);
                if (pings.length >= everyone.permittedLimit)
                    hits.push(this.hit("everyone_spam", everyone.action, [input.user_id], own(pings), { attempts: pings.length, permitted: 1 }, now, everyone.windowSeconds));
            }
        }
        const mentions = config.mentions;
        if (mentions.enabled && entry.mentions && !input.moderator && !exempt(mentions.exemptAccountAgeDays)) {
            const recent = within(mentions.windowSeconds).filter((item) => item.mentions);
            const total = recent.reduce((sum, item) => sum + item.mentions, 0);
            if (entry.mentions >= mentions.messageLimit)
                hits.push(this.hit("mention_spam", mentions.action, [input.user_id], own([entry]), { mentions: entry.mentions, window_mentions: total }, now, mentions.windowSeconds));
            else if (total >= mentions.windowLimit)
                hits.push(this.hit("mention_spam", mentions.action, [input.user_id], own(recent), { mentions: entry.mentions, window_mentions: total }, now, mentions.windowSeconds));
        }
        if (entry.edit)
            return this.finish(hits);
        const flood = config.flood;
        if (flood.enabled && !exempt(flood.exemptAccountAgeDays)) {
            const burst = posts(flood.windowSeconds);
            const spread = entry.dm ? [] : posts(flood.channelWindowSeconds).filter((item) => !item.dm && item.guild_id === entry.guild_id);
            const channels = new Set(spread.map((item) => item.channel_id)).size;
            if (burst.length >= flood.messageLimit)
                hits.push(this.hit("flood", flood.action, [input.user_id], own(burst), { messages: burst.length, channels }, now, flood.windowSeconds));
            else if (!input.moderator && channels >= flood.channelLimit)
                hits.push(this.hit("flood", flood.action, [input.user_id], own(spread), { messages: spread.length, channels }, now, flood.channelWindowSeconds));
        }
        const links = config.links;
        if (links.enabled && (entry.link || entry.invite) && !exempt(links.exemptAccountAgeDays)) {
            const recent = posts(links.windowSeconds);
            const invites = recent.filter((item) => item.invite);
            const linked = recent.filter((item) => item.link || item.invite);
            if (entry.invite && invites.length >= links.inviteLimit)
                hits.push(this.hit("link_spam", links.action, [input.user_id], own(invites), { invites: invites.length, links: linked.length }, now, links.windowSeconds));
            else if (linked.length >= links.linkLimit)
                hits.push(this.hit("link_spam", links.action, [input.user_id], own(linked), { invites: invites.length, links: linked.length }, now, links.windowSeconds));
        }
        const duplicates = config.duplicates;
        const burstConfig = config.burst;
        const keys = [entry.exact && `e:${entry.exact}`, entry.loose && `w:${entry.loose}`].filter(Boolean);
        const contentWindow = Math.max(duplicates.windowSeconds, burstConfig.windowSeconds) * 1000;
        const groups = keys.map((key) => {
            const list = (this.contents.get(key) ?? []).filter((item) => item.at >= now - contentWindow);
            list.push({ id: entry.id, user_id: entry.user_id, channel_id: entry.channel_id, guild_id: entry.guild_id, at: now, accountCreatedAt: input.accountCreatedAt });
            if (list.length > MAX_CONTENT_ENTRIES)
                list.splice(0, list.length - MAX_CONTENT_ENTRIES);
            this.contents.set(key, list);
            return list;
        });
        const plain = !entry.link && !entry.invite && !entry.mentions && !entry.everyone;
        const burstHit = burstConfig.enabled && (entry.link || entry.exact.length >= burstConfig.minLength) ? this.burstOf(groups, now, burstConfig, plain) : null;
        if (burstHit)
            hits.push(this.hit("new_account_burst", burstConfig.action, burstHit.users, burstHit.messages, { accounts: burstHit.users.length }, now, burstConfig.windowSeconds));
        else if (duplicates.enabled && (entry.link || entry.exact.length >= duplicates.minLength) && !exempt(duplicates.exemptAccountAgeDays)) {
            const mine = posts(duplicates.windowSeconds).filter((item) => item.exact === entry.exact || (!!entry.loose && item.loose === entry.loose));
            const channels = new Set(mine.map((item) => item.channel_id)).size;
            const best = this.bestGroup(groups, now - duplicates.windowSeconds * 1000, (item) => !this.isOlder(item, now, duplicates.exemptAccountAgeDays));
            if (best.users.length >= duplicates.accountLimit && looksCoordinated(best, plain))
                hits.push(this.hit("duplicate", duplicates.action, best.users, best.messages, { accounts: best.users.length, channels }, now, duplicates.windowSeconds));
            else if (!input.moderator && channels >= duplicates.channelLimit)
                hits.push(this.hit("duplicate", duplicates.action, [input.user_id], own(mine), { accounts: 1, channels }, now, duplicates.windowSeconds));
        }
        const attachments = config.attachments;
        if (attachments.enabled && entry.attachments.length) {
            const window = attachments.windowSeconds;
            const mine = posts(window);
            let worst = null;
            for (const hash of entry.attachments) {
                const list = mine.filter((item) => item.attachments.includes(hash));
                const channels = new Set(list.map((item) => item.channel_id)).size;
                if (!worst || channels > worst.channels)
                    worst = { hash, channels, list };
            }
            const groups = entry.attachments.map((hash) => {
                const key = `h:${hash}`;
                const list = (this.contents.get(key) ?? []).filter((item) => item.at >= now - window * 1000);
                list.push({ id: entry.id, user_id: entry.user_id, channel_id: entry.channel_id, guild_id: entry.guild_id, at: now, accountCreatedAt: input.accountCreatedAt });
                if (list.length > MAX_CONTENT_ENTRIES)
                    list.splice(0, list.length - MAX_CONTENT_ENTRIES);
                this.contents.set(key, list);
                return list;
            });
            const best = this.bestGroup(groups, now - window * 1000, (item) => !this.isOlder(item, now, attachments.exemptAccountAgeDays));
            if (best.users.length >= attachments.accountLimit && best.users.includes(input.user_id))
                hits.push(this.hit("duplicate_attachment", attachments.action, best.users, best.messages, { accounts: best.users.length, channels: worst?.channels ?? 1 }, now, window));
            else if (worst && worst.channels >= attachments.channelLimit && !exempt(attachments.exemptAccountAgeDays))
                hits.push(this.hit("duplicate_attachment", attachments.action, [input.user_id], own(worst.list), { accounts: 1, channels: worst.channels }, now, window));
        }
        const dms = config.dms;
        if (dms.enabled && entry.dm && !entry.knownRecipient && entry.exact.length >= dms.minLength && !exempt(dms.exemptAccountAgeDays)) {
            const same = posts(dms.windowSeconds).filter((item) => item.dm && !item.knownRecipient && item.exact === entry.exact);
            const recipients = new Set(same.map((item) => item.channel_id)).size;
            if (dms.sameContentLimit > 0 && recipients >= dms.sameContentLimit)
                hits.push(this.hit("dm_spam", dms.action, [input.user_id], own(same), { same_dms: recipients }, now, dms.windowSeconds));
        }
        return this.finish(hits);
    }
    burstOf(groups, now, config, plain) {
        if (config.exemptAccountAgeDays <= 0)
            return null;
        const best = this.bestGroup(groups, now - config.windowSeconds * 1000, (item) => !this.isOlder(item, now, config.exemptAccountAgeDays));
        return best.users.length >= config.accountLimit && looksCoordinated(best, plain) ? best : null;
    }
    isOlder(item, now, days) {
        return days > 0 && now - item.accountCreatedAt >= days * DAY;
    }
    bestGroup(groups, since, counts) {
        let best = { users: [], messages: [] };
        for (const group of groups) {
            const list = group.filter((item) => item.at >= since && counts(item));
            const users = [...new Set(list.map((item) => item.user_id))];
            if (users.length > best.users.length)
                best = { users, messages: list.map(({ id, user_id, channel_id, guild_id }) => ({ id, user_id, channel_id, guild_id })) };
        }
        return best;
    }
    hit(rule, action, users, messages, detail, now, windowSeconds) {
        const fresh = users.filter((user) => (this.cooldowns.get(`${rule}:${user}`) ?? 0) <= now);
        for (const user of fresh)
            this.cooldowns.set(`${rule}:${user}`, now + windowSeconds * 1000);
        const acted = fresh.length ? fresh : users;
        return {
            rule,
            action,
            users: acted,
            messages: messages.filter((message) => acted.includes(message.user_id)),
            repeat: !fresh.length,
            detail,
        };
    }
    finish(hits) {
        return hits.sort((a, b) => exports.SPAM_ACTION_ORDER.indexOf(b.action) - exports.SPAM_ACTION_ORDER.indexOf(a.action));
    }
    horizon(config) {
        return (Math.max(config.everyone.windowSeconds, config.mentions.windowSeconds, config.flood.windowSeconds, config.flood.channelWindowSeconds, config.duplicates.windowSeconds, config.links.windowSeconds, config.burst.windowSeconds, config.attachments.windowSeconds, config.dms.windowSeconds, 1) * 1000);
    }
    sweep(now, config) {
        if (now - this.lastSweep < SWEEP_EVERY)
            return;
        this.lastSweep = now;
        const horizon = now - this.horizon(config);
        for (const [key, list] of this.users)
            if (!list.length || list[list.length - 1].at < horizon)
                this.users.delete(key);
        for (const [key, list] of this.contents)
            if (!list.length || list[list.length - 1].at < horizon)
                this.contents.delete(key);
        const contactHorizon = now - Math.max(config.dms.windowSeconds * 1000, HOUR);
        for (const [key, list] of this.contacts)
            if (!list.length || list[list.length - 1].at < contactHorizon)
                this.contacts.delete(key);
        for (const [key, until] of this.cooldowns)
            if (until <= now)
                this.cooldowns.delete(key);
    }
}
exports.SpamDetector = SpamDetector;
//# sourceMappingURL=SpamDetector.js.map