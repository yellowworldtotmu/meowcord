declare const router: import("express-serve-static-core").Router;
export declare const RULES: readonly ["hard_r", "soft_a", "word", "name_blocklist", "ip_limit", "everyone_spam", "mention_spam", "flood", "duplicate", "link_spam", "new_account_burst", "join_raid", "mention_raid", "dm_raid", "scam_link", "duplicate_attachment", "dm_spam", "signup_bot", "quarantine", "verification_level", "explicit_content", "ip_account_limit"];
export declare const pickAutomodSettings: () => {
    slurs: {
        enabled: boolean;
        action: import("../../../../util/config/types").AutomodSpamAction;
        includeSoftA: boolean;
        suspendDays: number;
        deleteAllMessages: boolean;
        violationDays: number;
        actOnVerifiedReports: boolean;
    };
    wordLists: {
        id: string;
        name: string;
        action: import("../../../../util/config/types").AutomodWordListAction;
        suspendDays: number;
        terms: string[];
    }[];
    allowList: string[];
    identityBlockedTerms: string[];
    registration: {
        joinReasonRequired: boolean;
        joinReasonMinLength: number;
        requireApproval: boolean;
        maxAccountsPerIpPerDay: number;
        maxAccountsPerIp: number;
        rateLimit: {
            count: number;
            window: number;
            enabled: boolean;
        };
    };
    login: {
        maxFailedAttemptsPerAccount: number;
        lockoutMinutes: number;
        maxAccountsPerIp: number;
        sessionActiveDays: number;
    };
    spam: import("../../../../util/config/types").AutomodSpamConfiguration;
    raids: {
        raidJoinThreshold: number;
        raidJoinWindowSeconds: number;
        raidNewAccountJoinThreshold: number;
        raidNewAccountHours: number;
        raidInviteJoinThreshold: number;
        raidPauseInvitesMinutes: number;
        dmRaidThreshold: number;
        dmRaidWindowSeconds: number;
        dmRaidPauseDmsMinutes: number;
        mentionRaidThreshold: number;
        mentionRaidWindowSeconds: number;
        harmfulLinkDomains: undefined;
    };
    ipAllowList: string[];
    scam: {
        enabled: boolean;
        action: import("../../../../util/config/types").AutomodSpamAction;
        lookalikes: boolean;
        giftBait: boolean;
        qrLogin: boolean;
        ipLoggers: boolean;
        shortenerAccountAgeDays: number;
        remoteListUrl: string;
        remoteListRefreshMinutes: number;
        extraDomains: string[];
        allowDomains: string[];
    };
    scamList: {
        url: string | null;
        domains: number;
        fetched_at: Date | null;
        error: string | null;
    };
    signup: {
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
    };
    quarantine: {
        enabled: boolean;
        hours: number;
        allowLinks: boolean;
        allowAttachments: boolean;
        allowEmbeds: boolean;
        maxMentions: number;
        maxDms: number;
    };
    verification: {
        enforce: boolean;
        requirePhoneForHighest: boolean;
    };
    explicitContent: {
        enabled: boolean;
        flagAllMedia: boolean;
        terms: string[];
        blockedHashes: string[];
    };
    federation: {
        reportToHome: boolean;
        acceptReports: boolean;
        reportsPerHourPerInstance: number;
    };
    policies: import("../../../../util/config/types").AutomodPoliciesConfiguration;
};
export default router;
//# sourceMappingURL=index.d.ts.map