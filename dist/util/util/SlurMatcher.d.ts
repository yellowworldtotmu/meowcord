export type SlurKind = "hard_r" | "soft_a";
export declare function foldForMatching(text: string): string;
export declare function findSlur(text: string | null | undefined, options?: {
    softA?: boolean;
    allowList?: readonly string[];
}): SlurKind | null;
export declare function findSlurMatch(text: string | null | undefined, options?: {
    softA?: boolean;
    allowList?: readonly string[];
}): {
    kind: SlurKind;
    matched: string;
} | null;
export declare function termPattern(term: string): RegExp | null;
export declare function findTerm(text: string | null | undefined, terms: readonly string[], allowList?: readonly string[]): {
    term: string;
    matched: string;
} | null;
export type AutomodListAction = "log" | "delete" | "timeout" | "hold" | "suspend" | "disable" | "name";
export interface AutomodMatchOptions {
    slurs?: boolean;
    softA?: boolean;
    wordLists?: readonly {
        id: string;
        name: string;
        terms: readonly string[];
        action: AutomodListAction;
        suspendDays?: number;
    }[];
    allowList?: readonly string[];
    names?: boolean;
}
export interface AutomodMatch {
    rule: SlurKind | "word";
    matched: string;
    term?: string;
    list?: {
        id: string;
        name: string;
        action: AutomodListAction;
        suspendDays?: number;
    };
}
export declare function matchAutomod(text: string | null | undefined, options: AutomodMatchOptions): AutomodMatch | null;
export declare function redactExcerpt(text: string, matched?: string, max?: number): string;
//# sourceMappingURL=SlurMatcher.d.ts.map