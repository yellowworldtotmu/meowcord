import type { AutomodExplicitContentConfiguration } from "../config/types/AutomodConfiguration";
export type VerificationShortfall = "email" | "account_age" | "membership_age" | "phone";
export interface VerificationFacts {
    verified: boolean;
    phone: boolean;
    accountAgeMs: number;
    memberAgeMs: number;
}
export declare const ACCOUNT_AGE_REQUIRED_MS: number;
export declare const MEMBERSHIP_AGE_REQUIRED_MS: number;
export declare function verificationShortfall(level: number, facts: VerificationFacts, requirePhoneForHighest?: boolean): VerificationShortfall | null;
export declare function verificationMessage(shortfall: VerificationShortfall, facts: VerificationFacts): string;
export declare const EXPLICIT_FILTER_DISABLED = 0;
export declare const EXPLICIT_FILTER_MEMBERS_WITHOUT_ROLES = 1;
export declare const EXPLICIT_FILTER_ALL_MEMBERS = 2;
export declare const explicitFilterApplies: (level: number | null | undefined, hasRoles: boolean) => boolean;
export interface ExplicitCandidate {
    filename?: string | null;
    description?: string | null;
    title?: string | null;
    content_type?: string | null;
    hash?: string | null;
}
export declare function explicitReason(file: ExplicitCandidate, config: AutomodExplicitContentConfiguration): "hash" | "name" | "media" | null;
//# sourceMappingURL=GuildVerification.d.ts.map