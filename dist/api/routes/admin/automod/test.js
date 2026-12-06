"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const SpamDetector_1 = require("@spacebar/util/util/SpamDetector");
const Quarantine_1 = require("@spacebar/util/util/Quarantine");
const GuildVerification_1 = require("@spacebar/util/util/GuildVerification");
const SignupSignals_1 = require("@spacebar/util/util/SignupSignals");
const IpGroups_1 = require("@spacebar/util/util/IpGroups");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const SlurMatcher_1 = require("@spacebar/util/util/SlurMatcher");
const router = (0, express_1.Router)({ mergeParams: true });
const describe = (match) => {
    if (!match)
        return null;
    const { slurs } = util_1.Config.get().automod;
    const action = match.rule === "word"
        ? match.list?.action === "suspend"
            ? `delete and suspend for ${match.list.suspendDays ?? slurs.suspendDays} days`
            : match.list?.action === "name"
                ? "block the name"
                : "delete the message"
        : `delete and suspend for ${slurs.suspendDays} days${slurs.deleteAllMessages ? ", then delete all of the user's messages" : ""}`;
    return { rule: match.rule, list: match.list ? { id: match.list.id, name: match.list.name } : null, term: match.term ?? null, matched: match.matched, action };
};
router.post("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    requestBody: "AdminAutomodTestSchema",
    description: "Check text against every saved automod rule without acting on it: word lists, names, scam links for new and older accounts, mention spam, the new account quarantine and explicit file names. Optional `email`, `username` and `ip` run the signup and address checks.",
}), (req, res) => {
    const { text, email, username, ip } = req.body;
    const { automod } = util_1.Config.get();
    const message = (0, util_2.instanceAutomodMatch)(text);
    const name = (0, IdentityModeration_1.findIdentityNameBlock)(text);
    const scamFor = (ageDays) => {
        const match = (0, util_2.scamMatchFor)(text, Date.now() - ageDays * 24 * 60 * 60 * 1000);
        return match
            ? { kind: match.kind, host: match.host ?? null, brand: match.brand ?? null, reason: match.reason, summary: (0, util_2.describeScam)(match), action: automod.scam.action }
            : null;
    };
    const mentions = (0, SpamDetector_1.countSpamMentions)(text);
    const group = ip ? (0, IpGroups_1.ipGroup)(ip) : null;
    res.json({
        scam: { enabled: automod.scam.enabled, new_account: automod.scam.enabled ? scamFor(0) : null, older_account: automod.scam.enabled ? scamFor(365) : null },
        mentions: {
            count: mentions,
            everyone: (0, SpamDetector_1.hasEveryoneMention)(text),
            limit: automod.spam.mentions.messageLimit,
            over_limit: automod.spam.mentions.enabled && mentions >= automod.spam.mentions.messageLimit,
        },
        quarantine: {
            enabled: automod.quarantine.enabled,
            hours: automod.quarantine.hours,
            blocks: (0, Quarantine_1.quarantineViolation)({ content: text, ownHosts: (0, util_2.ownHosts)() }, automod.quarantine),
        },
        explicit_file_name: (0, GuildVerification_1.explicitReason)({ filename: text }, automod.explicitContent),
        email: email
            ? {
                domain: (0, SignupSignals_1.emailDomainOf)(email),
                denied: (0, SignupSignals_1.isDeniedEmail)(email, automod.signup.deniedEmailDomains),
                disposable: (0, SignupSignals_1.isDisposableEmail)(email, automod.signup.allowedEmailDomains),
            }
            : null,
        username: username ? { similar_recent_signups: util_2.signupTracker.similar({ username }, automod.signup).names, limit: automod.signup.similarNameLimit } : null,
        ip: ip ? (group ? { group: group.key, exempt: (0, util_2.isIpCapExempt)(group.ip) } : { error: "not an IP address" }) : null,
        message: describe(message),
        name: name ? { rule: name.rule, list: name.list, term: name.term, matched: name.matched } : null,
        excerpt: (0, SlurMatcher_1.redactExcerpt)(text, message?.matched ?? name?.matched ?? undefined, 400),
    });
});
exports.default = router;
//# sourceMappingURL=test.js.map