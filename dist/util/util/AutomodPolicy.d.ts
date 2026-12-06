import { type AutomodPoliciesConfiguration, type AutomodPolicyKey, AutomodRulePolicy } from "../config/types/AutomodConfiguration";
export declare const POLICY_LOG_RULES: Record<AutomodPolicyKey, readonly string[]>;
export declare const policyKeyOf: (rule: string) => AutomodPolicyKey | null;
export declare const policyFor: (policies: Partial<AutomodPoliciesConfiguration> | undefined, key: AutomodPolicyKey) => AutomodRulePolicy;
export interface PolicySubject {
    user_id: string;
    bot?: boolean | null;
    verified?: boolean | null;
    federated?: boolean | null;
    staff?: boolean | null;
    createdAt?: number | null;
}
export type PolicyExemption = "user" | "server" | "staff" | "bot" | "verified_email" | "account_age";
export declare function policyExemption(policy: AutomodRulePolicy, subject: PolicySubject | null | undefined, guild_id?: string | null, now?: number): PolicyExemption | null;
//# sourceMappingURL=AutomodPolicy.d.ts.map