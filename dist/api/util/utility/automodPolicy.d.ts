import type { AutomodPolicyKey } from "@spacebar/util/config/types/AutomodConfiguration";
import { PolicyExemption } from "@spacebar/util/util/AutomodPolicy";
export interface PolicyAccount {
    id: string;
    bot?: boolean | null;
    verified?: boolean | null;
    rights?: string | bigint | number | null;
    federated_instance?: string | null;
    created_at?: Date | string | null;
    staff?: boolean;
}
export declare const rulePolicy: (key: AutomodPolicyKey) => import("@spacebar/util/config/types/AutomodConfiguration").AutomodRulePolicy;
export declare const isDryRun: (key: AutomodPolicyKey) => boolean;
export declare const ruleSwitchOn: (key: AutomodPolicyKey) => boolean;
export declare function createdAtOf(account: Pick<PolicyAccount, "id" | "federated_instance" | "created_at">): number;
export declare function exemptionFrom(key: AutomodPolicyKey, account: PolicyAccount | null | undefined, guild_id?: string | null): Promise<PolicyExemption | null>;
//# sourceMappingURL=automodPolicy.d.ts.map