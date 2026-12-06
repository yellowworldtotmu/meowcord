"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodConfiguration = exports.AutomodPoliciesConfiguration = exports.AutomodRulePolicy = exports.AUTOMOD_POLICY_KEYS = exports.AutomodFederationConfiguration = exports.AutomodExplicitContentConfiguration = exports.AutomodVerificationConfiguration = exports.AutomodQuarantineConfiguration = exports.AutomodSignupConfiguration = exports.AutomodScamConfiguration = exports.AutomodSpamConfiguration = exports.AutomodSpamDmConfiguration = exports.AutomodSpamAttachmentConfiguration = exports.AutomodSpamBurstConfiguration = exports.AutomodSpamLinkConfiguration = exports.AutomodSpamDuplicateConfiguration = exports.AutomodSpamFloodConfiguration = exports.AutomodSpamMentionConfiguration = exports.AutomodSpamEveryoneConfiguration = exports.AutomodLoginConfiguration = exports.AutomodRegistrationConfiguration = exports.AutomodSlurConfiguration = void 0;
class AutomodSlurConfiguration {
    enabled = true;
    action = "suspend";
    includeSoftA = false;
    suspendDays = 7;
    deleteAllMessages = true;
    violationDays = 90;
    actOnVerifiedReports = true;
}
exports.AutomodSlurConfiguration = AutomodSlurConfiguration;
class AutomodRegistrationConfiguration {
    maxAccountsPerIpPerDay = 0;
    maxAccountsPerIp = 0;
}
exports.AutomodRegistrationConfiguration = AutomodRegistrationConfiguration;
class AutomodLoginConfiguration {
    maxFailedAttemptsPerAccount = 10;
    lockoutMinutes = 15;
    maxAccountsPerIp = 0;
    sessionActiveDays = 30;
}
exports.AutomodLoginConfiguration = AutomodLoginConfiguration;
class AutomodSpamEveryoneConfiguration {
    enabled = true;
    action = "timeout";
    windowSeconds = 600;
    unpermittedLimit = 2;
    permittedLimit = 4;
    exemptAccountAgeDays = 0;
}
exports.AutomodSpamEveryoneConfiguration = AutomodSpamEveryoneConfiguration;
class AutomodSpamMentionConfiguration {
    enabled = true;
    action = "timeout";
    messageLimit = 10;
    windowLimit = 20;
    windowSeconds = 60;
    exemptAccountAgeDays = 0;
}
exports.AutomodSpamMentionConfiguration = AutomodSpamMentionConfiguration;
class AutomodSpamFloodConfiguration {
    enabled = true;
    action = "timeout";
    messageLimit = 15;
    windowSeconds = 10;
    channelLimit = 5;
    channelWindowSeconds = 30;
    exemptAccountAgeDays = 0;
}
exports.AutomodSpamFloodConfiguration = AutomodSpamFloodConfiguration;
class AutomodSpamDuplicateConfiguration {
    enabled = true;
    action = "delete";
    minLength = 30;
    windowSeconds = 120;
    channelLimit = 3;
    accountLimit = 5;
    exemptAccountAgeDays = 0;
}
exports.AutomodSpamDuplicateConfiguration = AutomodSpamDuplicateConfiguration;
class AutomodSpamLinkConfiguration {
    enabled = true;
    action = "delete";
    inviteLimit = 2;
    linkLimit = 4;
    windowSeconds = 300;
    exemptAccountAgeDays = 7;
}
exports.AutomodSpamLinkConfiguration = AutomodSpamLinkConfiguration;
class AutomodSpamBurstConfiguration {
    enabled = true;
    action = "suspend";
    accountLimit = 4;
    minLength = 10;
    windowSeconds = 300;
    exemptAccountAgeDays = 1;
}
exports.AutomodSpamBurstConfiguration = AutomodSpamBurstConfiguration;
class AutomodSpamAttachmentConfiguration {
    enabled = true;
    action = "delete";
    channelLimit = 3;
    accountLimit = 3;
    minBytes = 256;
    windowSeconds = 600;
    exemptAccountAgeDays = 7;
}
exports.AutomodSpamAttachmentConfiguration = AutomodSpamAttachmentConfiguration;
class AutomodSpamDmConfiguration {
    enabled = true;
    action = "timeout";
    openLimit = 10;
    friendRequestLimit = 10;
    sameContentLimit = 4;
    minLength = 8;
    windowSeconds = 600;
    exemptAccountAgeDays = 0;
    newAccountHours = 72;
    newAccountDmsPerHour = 5;
}
exports.AutomodSpamDmConfiguration = AutomodSpamDmConfiguration;
class AutomodSpamConfiguration {
    everyone = new AutomodSpamEveryoneConfiguration();
    mentions = new AutomodSpamMentionConfiguration();
    flood = new AutomodSpamFloodConfiguration();
    duplicates = new AutomodSpamDuplicateConfiguration();
    links = new AutomodSpamLinkConfiguration();
    burst = new AutomodSpamBurstConfiguration();
    attachments = new AutomodSpamAttachmentConfiguration();
    dms = new AutomodSpamDmConfiguration();
    ignoreLinkDomains = ["tenor.com", "giphy.com", "klipy.com"];
    timeoutMinutes = 60;
    suspendHours = 24;
    escalateAfterStrikes = 3;
    strikeWindowHours = 24;
}
exports.AutomodSpamConfiguration = AutomodSpamConfiguration;
class AutomodScamConfiguration {
    enabled = true;
    action = "delete";
    lookalikes = true;
    giftBait = true;
    qrLogin = true;
    ipLoggers = true;
    shortenerAccountAgeDays = 7;
    extraDomains = [];
    allowDomains = [];
    remoteListUrl = "";
    remoteListRefreshMinutes = 360;
}
exports.AutomodScamConfiguration = AutomodScamConfiguration;
class AutomodSignupConfiguration {
    enabled = true;
    logScore = 20;
    holdScore = 60;
    refuseScore = 0;
    windowMinutes = 30;
    disposableEmailWeight = 40;
    similarNameWeight = 30;
    similarNameLimit = 3;
    samePasswordWeight = 30;
    samePasswordLimit = 2;
    fastCaptchaWeight = 25;
    fastCaptchaMs = 1500;
    deniedEmailDomains = [];
    allowedEmailDomains = [];
}
exports.AutomodSignupConfiguration = AutomodSignupConfiguration;
class AutomodQuarantineConfiguration {
    enabled = false;
    hours = 24;
    allowLinks = false;
    allowAttachments = false;
    allowEmbeds = false;
    maxMentions = 2;
    maxDms = 3;
}
exports.AutomodQuarantineConfiguration = AutomodQuarantineConfiguration;
class AutomodVerificationConfiguration {
    enforce = true;
    requirePhoneForHighest = false;
}
exports.AutomodVerificationConfiguration = AutomodVerificationConfiguration;
class AutomodExplicitContentConfiguration {
    enabled = true;
    flagAllMedia = false;
    terms = ["nsfw", "porn", "porno", "xxx", "hentai", "nude", "nudes", "onlyfans", "r34", "rule34", "gore"];
    blockedHashes = [];
}
exports.AutomodExplicitContentConfiguration = AutomodExplicitContentConfiguration;
class AutomodFederationConfiguration {
    reportToHome = true;
    acceptReports = true;
    reportsPerHourPerInstance = 120;
}
exports.AutomodFederationConfiguration = AutomodFederationConfiguration;
exports.AUTOMOD_POLICY_KEYS = [
    "everyoneSpam",
    "mentionSpam",
    "flood",
    "duplicate",
    "linkSpam",
    "newAccountBurst",
    "duplicateAttachment",
    "dmSpam",
    "scamLink",
    "slurs",
    "wordLists",
    "quarantine",
    "verificationLevel",
    "ipAccountLimit",
    "ipLimit",
    "signupBot",
    "explicitContent",
    "joinRaid",
    "mentionRaid",
    "dmRaid",
];
class AutomodRulePolicy {
    enabled = true;
    dryRun = false;
    exemptStaff = false;
    exemptBots = false;
    exemptVerifiedEmail = false;
    exemptAccountAgeDays = 0;
    exemptUserIds = [];
    exemptGuildIds = [];
    constructor(defaults = {}) {
        Object.assign(this, defaults);
    }
}
exports.AutomodRulePolicy = AutomodRulePolicy;
const spamPolicy = () => new AutomodRulePolicy({ exemptStaff: true, exemptBots: true });
class AutomodPoliciesConfiguration {
    everyoneSpam = spamPolicy();
    mentionSpam = spamPolicy();
    flood = spamPolicy();
    duplicate = spamPolicy();
    linkSpam = spamPolicy();
    newAccountBurst = spamPolicy();
    duplicateAttachment = spamPolicy();
    dmSpam = spamPolicy();
    scamLink = new AutomodRulePolicy({ exemptBots: true });
    slurs = new AutomodRulePolicy();
    wordLists = new AutomodRulePolicy();
    quarantine = new AutomodRulePolicy({ exemptStaff: true, exemptBots: true });
    verificationLevel = new AutomodRulePolicy({ exemptBots: true });
    ipAccountLimit = new AutomodRulePolicy({ exemptStaff: true });
    ipLimit = new AutomodRulePolicy();
    signupBot = new AutomodRulePolicy();
    explicitContent = new AutomodRulePolicy();
    joinRaid = new AutomodRulePolicy({ exemptStaff: true });
    mentionRaid = new AutomodRulePolicy({ exemptStaff: true });
    dmRaid = new AutomodRulePolicy({ exemptStaff: true });
}
exports.AutomodPoliciesConfiguration = AutomodPoliciesConfiguration;
class AutomodConfiguration {
    slurs = new AutomodSlurConfiguration();
    wordLists = [];
    allowList = [];
    ipAllowList = [];
    registration = new AutomodRegistrationConfiguration();
    login = new AutomodLoginConfiguration();
    spam = new AutomodSpamConfiguration();
    scam = new AutomodScamConfiguration();
    signup = new AutomodSignupConfiguration();
    quarantine = new AutomodQuarantineConfiguration();
    verification = new AutomodVerificationConfiguration();
    explicitContent = new AutomodExplicitContentConfiguration();
    federation = new AutomodFederationConfiguration();
    policies = new AutomodPoliciesConfiguration();
}
exports.AutomodConfiguration = AutomodConfiguration;
//# sourceMappingURL=AutomodConfiguration.js.map