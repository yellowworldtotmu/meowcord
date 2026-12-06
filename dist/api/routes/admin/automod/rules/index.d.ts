import { type AutomodConfiguration, type AutomodPolicyKey, type AutomodSpamAction } from "@spacebar/util/config/types/AutomodConfiguration";
declare const router: import("express-serve-static-core").Router;
type Holder = Record<string, unknown>;
interface RuleDefinition {
    holder?: (automod: AutomodConfiguration) => Holder;
    switchKey?: string;
    actions?: readonly AutomodSpamAction[];
    section: string;
    exemptions: readonly ("staff" | "bots" | "verified" | "age" | "users" | "servers")[];
}
export declare const RULE_DEFINITIONS: Record<AutomodPolicyKey, RuleDefinition>;
export declare function describeRule(key: AutomodPolicyKey, automod?: AutomodConfiguration): {
    key: "dmRaid" | "dmSpam" | "duplicate" | "duplicateAttachment" | "everyoneSpam" | "explicitContent" | "flood" | "ipAccountLimit" | "ipLimit" | "joinRaid" | "linkSpam" | "mentionRaid" | "mentionSpam" | "newAccountBurst" | "quarantine" | "scamLink" | "signupBot" | "slurs" | "verificationLevel" | "wordLists";
    log_rules: readonly string[];
    section: string;
    enabled: boolean;
    action: AutomodSpamAction | null;
    actions: readonly AutomodSpamAction[] | null;
    exemptions: readonly ("age" | "bots" | "servers" | "staff" | "users" | "verified")[];
    policy: {
        enabled: boolean;
        dryRun: boolean;
        exemptStaff: boolean;
        exemptBots: boolean;
        exemptVerifiedEmail: boolean;
        exemptAccountAgeDays: number;
        exemptUserIds: string[];
        exemptGuildIds: string[];
    };
};
export default router;
//# sourceMappingURL=index.d.ts.map