import { ScamMatch } from "@spacebar/util/util/ScamLinks";
export declare function ownHosts(): string[];
export declare function scamMatchFor(content: string | null | undefined, accountCreatedAt: number, now?: number): ScamMatch | null;
export declare const describeScam: (match: ScamMatch) => string;
export declare const scamListStatus: () => {
    url: string | null;
    domains: number;
    fetched_at: Date | null;
    error: string | null;
};
export declare function refreshScamList(): Promise<{
    url: string | null;
    domains: number;
    fetched_at: Date | null;
    error: string | null;
}>;
export declare function refreshScamListWhenDue(): Promise<{
    url: string | null;
    domains: number;
    fetched_at: Date | null;
    error: string | null;
} | undefined> | undefined;
export declare function startScamListRefresh(): void;
//# sourceMappingURL=scamGuard.d.ts.map