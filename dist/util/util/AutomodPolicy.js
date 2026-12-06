"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.policyFor = exports.policyKeyOf = exports.POLICY_LOG_RULES = void 0;
exports.policyExemption = policyExemption;
const AutomodConfiguration_1 = require("../config/types/AutomodConfiguration");
const DAY = 24 * 60 * 60 * 1000;
exports.POLICY_LOG_RULES = {
    everyoneSpam: ["everyone_spam"],
    mentionSpam: ["mention_spam"],
    flood: ["flood"],
    duplicate: ["duplicate"],
    linkSpam: ["link_spam"],
    newAccountBurst: ["new_account_burst"],
    duplicateAttachment: ["duplicate_attachment"],
    dmSpam: ["dm_spam"],
    scamLink: ["scam_link"],
    slurs: ["hard_r", "soft_a"],
    wordLists: ["word"],
    quarantine: ["quarantine"],
    verificationLevel: ["verification_level"],
    ipAccountLimit: ["ip_account_limit"],
    ipLimit: ["ip_limit"],
    signupBot: ["signup_bot"],
    explicitContent: ["explicit_content"],
    joinRaid: ["join_raid"],
    mentionRaid: ["mention_raid"],
    dmRaid: ["dm_raid"],
};
const policyKeyOf = (rule) => AutomodConfiguration_1.AUTOMOD_POLICY_KEYS.find((key) => exports.POLICY_LOG_RULES[key].includes(rule)) ?? null;
exports.policyKeyOf = policyKeyOf;
const policyFor = (policies, key) => Object.assign(new AutomodConfiguration_1.AutomodRulePolicy(), policies?.[key] ?? {});
exports.policyFor = policyFor;
function policyExemption(policy, subject, guild_id, now = Date.now()) {
    if (guild_id && policy.exemptGuildIds.includes(guild_id))
        return "server";
    if (!subject)
        return null;
    if (policy.exemptUserIds.includes(subject.user_id))
        return "user";
    if (policy.exemptStaff && subject.staff)
        return "staff";
    if (policy.exemptBots && subject.bot)
        return "bot";
    if (policy.exemptVerifiedEmail && subject.verified && !subject.federated)
        return "verified_email";
    if (policy.exemptAccountAgeDays > 0 && typeof subject.createdAt === "number" && now - subject.createdAt >= policy.exemptAccountAgeDays * DAY)
        return "account_age";
    return null;
}
//# sourceMappingURL=AutomodPolicy.js.map