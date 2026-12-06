export type AutomodSpamAction = "log" | "delete" | "timeout" | "hold" | "suspend" | "disable";
export declare class AutomodSlurConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    includeSoftA: boolean;
    suspendDays: number;
    deleteAllMessages: boolean;
    violationDays: number;
    actOnVerifiedReports: boolean;
}
export type AutomodWordListAction = "log" | "delete" | "timeout" | "hold" | "suspend" | "disable" | "name";
export interface AutomodWordList {
    id: string;
    name: string;
    terms: string[];
    action: AutomodWordListAction;
    suspendDays: number;
}
export declare class AutomodRegistrationConfiguration {
    maxAccountsPerIpPerDay: number;
    maxAccountsPerIp: number;
}
export declare class AutomodLoginConfiguration {
    maxFailedAttemptsPerAccount: number;
    lockoutMinutes: number;
    maxAccountsPerIp: number;
    sessionActiveDays: number;
}
export declare class AutomodSpamEveryoneConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    windowSeconds: number;
    unpermittedLimit: number;
    permittedLimit: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamMentionConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    messageLimit: number;
    windowLimit: number;
    windowSeconds: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamFloodConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    messageLimit: number;
    windowSeconds: number;
    channelLimit: number;
    channelWindowSeconds: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamDuplicateConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    minLength: number;
    windowSeconds: number;
    channelLimit: number;
    accountLimit: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamLinkConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    inviteLimit: number;
    linkLimit: number;
    windowSeconds: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamBurstConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    accountLimit: number;
    minLength: number;
    windowSeconds: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamAttachmentConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    channelLimit: number;
    accountLimit: number;
    minBytes: number;
    windowSeconds: number;
    exemptAccountAgeDays: number;
}
export declare class AutomodSpamDmConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    openLimit: number;
    friendRequestLimit: number;
    sameContentLimit: number;
    minLength: number;
    windowSeconds: number;
    exemptAccountAgeDays: number;
    newAccountHours: number;
    newAccountDmsPerHour: number;
}
export declare class AutomodSpamConfiguration {
    everyone: AutomodSpamEveryoneConfiguration;
    mentions: AutomodSpamMentionConfiguration;
    flood: AutomodSpamFloodConfiguration;
    duplicates: AutomodSpamDuplicateConfiguration;
    links: AutomodSpamLinkConfiguration;
    burst: AutomodSpamBurstConfiguration;
    attachments: AutomodSpamAttachmentConfiguration;
    dms: AutomodSpamDmConfiguration;
    ignoreLinkDomains: string[];
    timeoutMinutes: number;
    suspendHours: number;
    escalateAfterStrikes: number;
    strikeWindowHours: number;
}
export declare class AutomodScamConfiguration {
    enabled: boolean;
    action: AutomodSpamAction;
    lookalikes: boolean;
    giftBait: boolean;
    qrLogin: boolean;
    ipLoggers: boolean;
    shortenerAccountAgeDays: number;
    extraDomains: string[];
    allowDomains: string[];
    remoteListUrl: string;
    remoteListRefreshMinutes: number;
}
export declare class AutomodSignupConfiguration {
    enabled: boolean;
    logScore: number;
    holdScore: number;
    refuseScore: number;
    windowMinutes: number;
    disposableEmailWeight: number;
    similarNameWeight: number;
    similarNameLimit: number;
    samePasswordWeight: number;
    samePasswordLimit: number;
    fastCaptchaWeight: number;
    fastCaptchaMs: number;
    deniedEmailDomains: string[];
    allowedEmailDomains: string[];
}
export declare class AutomodQuarantineConfiguration {
    enabled: boolean;
    hours: number;
    allowLinks: boolean;
    allowAttachments: boolean;
    allowEmbeds: boolean;
    maxMentions: number;
    maxDms: number;
}
export declare class AutomodVerificationConfiguration {
    enforce: boolean;
    requirePhoneForHighest: boolean;
}
export declare class AutomodExplicitContentConfiguration {
    enabled: boolean;
    flagAllMedia: boolean;
    terms: string[];
    blockedHashes: string[];
}
export declare class AutomodFederationConfiguration {
    reportToHome: boolean;
    acceptReports: boolean;
    reportsPerHourPerInstance: number;
}
export declare const AUTOMOD_POLICY_KEYS: readonly ["everyoneSpam", "mentionSpam", "flood", "duplicate", "linkSpam", "newAccountBurst", "duplicateAttachment", "dmSpam", "scamLink", "slurs", "wordLists", "quarantine", "verificationLevel", "ipAccountLimit", "ipLimit", "signupBot", "explicitContent", "joinRaid", "mentionRaid", "dmRaid"];
export type AutomodPolicyKey = (typeof AUTOMOD_POLICY_KEYS)[number];
export declare class AutomodRulePolicy {
    enabled: boolean;
    dryRun: boolean;
    exemptStaff: boolean;
    exemptBots: boolean;
    exemptVerifiedEmail: boolean;
    exemptAccountAgeDays: number;
    exemptUserIds: string[];
    exemptGuildIds: string[];
    constructor(defaults?: Partial<Pick<AutomodRulePolicy, "exemptStaff" | "exemptBots">>);
}
export declare class AutomodPoliciesConfiguration {
    everyoneSpam: AutomodRulePolicy;
    mentionSpam: AutomodRulePolicy;
    flood: AutomodRulePolicy;
    duplicate: AutomodRulePolicy;
    linkSpam: AutomodRulePolicy;
    newAccountBurst: AutomodRulePolicy;
    duplicateAttachment: AutomodRulePolicy;
    dmSpam: AutomodRulePolicy;
    scamLink: AutomodRulePolicy;
    slurs: AutomodRulePolicy;
    wordLists: AutomodRulePolicy;
    quarantine: AutomodRulePolicy;
    verificationLevel: AutomodRulePolicy;
    ipAccountLimit: AutomodRulePolicy;
    ipLimit: AutomodRulePolicy;
    signupBot: AutomodRulePolicy;
    explicitContent: AutomodRulePolicy;
    joinRaid: AutomodRulePolicy;
    mentionRaid: AutomodRulePolicy;
    dmRaid: AutomodRulePolicy;
}
export declare class AutomodConfiguration {
    slurs: AutomodSlurConfiguration;
    wordLists: AutomodWordList[];
    allowList: string[];
    ipAllowList: string[];
    registration: AutomodRegistrationConfiguration;
    login: AutomodLoginConfiguration;
    spam: AutomodSpamConfiguration;
    scam: AutomodScamConfiguration;
    signup: AutomodSignupConfiguration;
    quarantine: AutomodQuarantineConfiguration;
    verification: AutomodVerificationConfiguration;
    explicitContent: AutomodExplicitContentConfiguration;
    federation: AutomodFederationConfiguration;
    policies: AutomodPoliciesConfiguration;
}
//# sourceMappingURL=AutomodConfiguration.d.ts.map