"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RULE_DEFINITIONS = void 0;
exports.describeRule = describeRule;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const AutomodConfiguration_1 = require("@spacebar/util/config/types/AutomodConfiguration");
const AutomodPolicy_1 = require("@spacebar/util/util/AutomodPolicy");
const SpamDetector_1 = require("@spacebar/util/util/SpamDetector");
const router = (0, express_1.Router)({ mergeParams: true });
const MESSAGE_EXEMPTIONS = ["staff", "bots", "verified", "age", "users", "servers"];
const spam = (name) => ({
    holder: (automod) => automod.spam[name],
    switchKey: "enabled",
    actions: SpamDetector_1.SPAM_ACTION_ORDER,
    section: "automod-spam",
    exemptions: ["staff", "bots", "verified", "users", "servers"],
});
exports.RULE_DEFINITIONS = {
    everyoneSpam: spam("everyone"),
    mentionSpam: spam("mentions"),
    flood: spam("flood"),
    duplicate: spam("duplicates"),
    linkSpam: spam("links"),
    newAccountBurst: spam("burst"),
    duplicateAttachment: spam("attachments"),
    dmSpam: spam("dms"),
    scamLink: { holder: (automod) => automod.scam, switchKey: "enabled", actions: SpamDetector_1.SPAM_ACTION_ORDER, section: "automod-scam", exemptions: MESSAGE_EXEMPTIONS },
    slurs: { holder: (automod) => automod.slurs, switchKey: "enabled", actions: SpamDetector_1.SPAM_ACTION_ORDER, section: "automod-slurs", exemptions: MESSAGE_EXEMPTIONS },
    wordLists: { section: "automod-lists", exemptions: MESSAGE_EXEMPTIONS },
    quarantine: { holder: (automod) => automod.quarantine, switchKey: "enabled", section: "automod-quarantine", exemptions: MESSAGE_EXEMPTIONS },
    verificationLevel: {
        holder: (automod) => automod.verification,
        switchKey: "enforce",
        section: "automod-servers",
        exemptions: MESSAGE_EXEMPTIONS,
    },
    ipAccountLimit: { section: "automod-ip-caps", exemptions: ["staff", "age", "users"] },
    ipLimit: { section: "automod-registration", exemptions: [] },
    signupBot: { holder: (automod) => automod.signup, switchKey: "enabled", section: "automod-signup-scoring", exemptions: [] },
    explicitContent: {
        holder: (automod) => automod.explicitContent,
        switchKey: "enabled",
        section: "automod-servers",
        exemptions: MESSAGE_EXEMPTIONS,
    },
    joinRaid: { section: "automod-raid-settings", exemptions: MESSAGE_EXEMPTIONS },
    mentionRaid: { section: "automod-raid-settings", exemptions: ["users", "servers"] },
    dmRaid: { section: "automod-raid-settings", exemptions: MESSAGE_EXEMPTIONS },
};
function describeRule(key, automod = util_1.Config.get().automod) {
    const definition = exports.RULE_DEFINITIONS[key];
    const holder = definition.holder?.(automod);
    const policy = (0, AutomodPolicy_1.policyFor)(automod.policies, key);
    return {
        key,
        log_rules: AutomodPolicy_1.POLICY_LOG_RULES[key],
        section: definition.section,
        enabled: holder && definition.switchKey ? holder[definition.switchKey] !== false : policy.enabled,
        action: definition.actions && holder ? (holder.action ?? null) : null,
        actions: definition.actions ?? null,
        exemptions: definition.exemptions,
        policy: { ...policy, exemptUserIds: [...policy.exemptUserIds], exemptGuildIds: [...policy.exemptGuildIds] },
    };
}
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Every automod rule with its switch, action, dry run and exemptions, and what it caught over the last `days` days (7 by default): hits, dry runs, confirmed hits and hits a moderator undid or marked as a false positive.",
    query: { days: { type: "number", required: false } },
}), async (req, res) => {
    const days = Math.min(Math.max(Math.round(Number(req.query.days) || 7), 1), 90);
    const rows = await database_1.AutomodAction.createQueryBuilder("a")
        .select("a.rule", "rule")
        .addSelect("COUNT(*)", "hits")
        .addSelect("SUM(CASE WHEN a.would_action IS NOT NULL THEN 1 ELSE 0 END)", "dry_run")
        .addSelect("SUM(CASE WHEN a.reversed = :yes THEN 1 ELSE 0 END)", "reversed")
        .addSelect("SUM(CASE WHEN a.confirmed_at IS NOT NULL THEN 1 ELSE 0 END)", "confirmed")
        .where("a.created_at > :since", { since: new Date(Date.now() - days * 24 * 60 * 60 * 1000) })
        .setParameters({ yes: true })
        .groupBy("a.rule")
        .getRawMany();
    const automod = util_1.Config.get().automod;
    res.json({
        days,
        rules: AutomodConfiguration_1.AUTOMOD_POLICY_KEYS.map((key) => {
            const counted = rows.filter((row) => AutomodPolicy_1.POLICY_LOG_RULES[key].includes(row.rule));
            const sum = (field) => counted.reduce((total, row) => total + Number(row[field] ?? 0), 0);
            return { ...describeRule(key, automod), counts: { hits: sum("hits"), dry_run: sum("dry_run"), false_positives: sum("reversed"), confirmed: sum("confirmed") } };
        }),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map