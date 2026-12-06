export declare const defaultIdentityBlockedTerms: string[];
export declare function normalizeIdentityName(value: string): string;
export declare function isIdentityNameBlocked(value: string, terms?: readonly string[]): boolean;
export declare function identityBlockedTerm(value: string, terms?: readonly string[]): string | null;
export interface IdentityNameBlock {
    value: string;
    field: string;
    rule: "hard_r" | "soft_a" | "word" | "name_blocklist";
    term: string | null;
    matched: string | null;
    list: {
        id: string;
        name: string;
    } | null;
    actor: IdentityActor;
}
export interface IdentityActor {
    user_id?: string | null;
    username?: string | null;
    guild_id?: string | null;
    source?: "registration";
}
export declare function onIdentityNameBlocked(listener: (block: IdentityNameBlock) => void): void;
export declare function findIdentityNameBlock(value: string): {
    rule: "word" | import("./SlurMatcher").SlurKind;
    term: string | null;
    matched: string;
    list: {
        id: string;
        name: string;
    } | null;
} | {
    rule: "name_blocklist";
    term: string;
    matched: null;
    list: null;
} | null;
export declare function assertIdentityNameAllowed(value: string | null | undefined, field?: string, actor?: IdentityActor): void;
//# sourceMappingURL=IdentityModeration.d.ts.map