"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickAutomodSettings = exports.RULES = void 0;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
exports.RULES = [
    "hard_r",
    "soft_a",
    "word",
    "name_blocklist",
    "ip_limit",
    "everyone_spam",
    "mention_spam",
    "flood",
    "duplicate",
    "link_spam",
    "new_account_burst",
    "join_raid",
    "mention_raid",
    "dm_raid",
    "scam_link",
    "duplicate_attachment",
    "dm_spam",
    "signup_bot",
    "quarantine",
    "verification_level",
    "explicit_content",
    "ip_account_limit",
];
const pickAutomodSettings = () => {
    const { automod, register, user, limits, guild } = util_2.Config.get();
    return {
        slurs: { ...automod.slurs },
        wordLists: automod.wordLists.map((list) => ({ ...list, terms: [...list.terms] })),
        allowList: [...automod.allowList],
        identityBlockedTerms: [...(user.identityBlockedTerms ?? [])],
        registration: {
            joinReasonRequired: register.joinReason.required,
            joinReasonMinLength: register.joinReason.minLength,
            requireApproval: register.requireApproval,
            maxAccountsPerIpPerDay: automod.registration.maxAccountsPerIpPerDay,
            maxAccountsPerIp: automod.registration.maxAccountsPerIp,
            rateLimit: { count: limits.rate.routes.auth.register.count, window: limits.rate.routes.auth.register.window, enabled: limits.rate.enabled },
        },
        login: { ...automod.login },
        spam: JSON.parse(JSON.stringify(automod.spam)),
        raids: { ...guild.safety, harmfulLinkDomains: undefined },
        ipAllowList: [...(automod.ipAllowList ?? [])],
        scam: { ...automod.scam, extraDomains: [...automod.scam.extraDomains], allowDomains: [...automod.scam.allowDomains] },
        scamList: (0, util_1.scamListStatus)(),
        signup: { ...automod.signup, deniedEmailDomains: [...automod.signup.deniedEmailDomains], allowedEmailDomains: [...automod.signup.allowedEmailDomains] },
        quarantine: { ...automod.quarantine },
        verification: { ...automod.verification },
        explicitContent: { ...automod.explicitContent, terms: [...automod.explicitContent.terms], blockedHashes: [...automod.explicitContent.blockedHashes] },
        federation: { ...automod.federation },
        policies: JSON.parse(JSON.stringify(automod.policies)),
    };
};
exports.pickAutomodSettings = pickAutomodSettings;
const countSince = async (since) => {
    const rows = await database_1.AutomodAction.createQueryBuilder("a")
        .select("a.rule", "rule")
        .addSelect("COUNT(*)", "count")
        .where("a.created_at > :since", { since })
        .groupBy("a.rule")
        .getRawMany();
    const byRule = Object.fromEntries(exports.RULES.map((rule) => [rule, Number(rows.find((row) => row.rule === rule)?.count ?? 0)]));
    return { total: rows.reduce((sum, row) => sum + Number(row.count), 0), by_rule: byRule };
};
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Instance automod settings, action counts for the last day and week, and how many accounts wait for approval",
}), async (req, res) => {
    const now = Date.now();
    const [day, week, pending, suspended, live] = await Promise.all([
        countSince(new Date(now - 24 * 60 * 60 * 1000)),
        countSince(new Date(now - 7 * 24 * 60 * 60 * 1000)),
        database_1.User.count({ where: { join_status: "pending" } }),
        database_1.User.count({ where: { suspended_until: (0, typeorm_1.MoreThan)(new Date(now)) } }),
        database_1.RaidIncident.count({ where: { ended_at: (0, typeorm_1.IsNull)(), last_event_at: (0, typeorm_1.MoreThan)(new Date(now - util_1.INCIDENT_IDLE_MS)) } }),
    ]);
    res.json({ settings: (0, exports.pickAutomodSettings)(), counts: { day, week }, pending_accounts: pending, suspended_accounts: suspended, live_incidents: live });
});
exports.default = router;
//# sourceMappingURL=index.js.map