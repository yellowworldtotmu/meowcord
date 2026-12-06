import { RegexPatternMatch } from "./automodRegexMatch";
export declare const REGEX_TIMEOUT_MS = 250;
export declare const MAX_REGEX_WORKERS = 4;
export declare function matchRegexPatternsWithTimeout(content: string, patterns: string[]): Promise<RegexPatternMatch[] | null>;
//# sourceMappingURL=automodRegex.d.ts.map