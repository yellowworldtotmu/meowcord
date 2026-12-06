export declare const DISCOVERY_MAX_KEYWORDS = 10;
export declare const DISCOVERY_KEYWORD_LENGTH = 30;
export declare const DISCOVERY_MAX_CATEGORIES = 5;
export declare const DISCOVERY_TERM_LENGTH = 32;
export declare const DISCOVERY_MAX_TERMS = 120;
export declare const DISCOVERY_QUERY_WORDS = 6;
export declare const DISCOVERY_QUERY_LENGTH = 100;
export declare const DISCOVERY_ACTIVE_WINDOW: number;
export declare const DiscoveryTermWeight: {
    readonly exact: 4;
    readonly name: 3;
    readonly keyword: 2;
    readonly description: 1;
    readonly category: 0;
};
export declare const discoveryWords: (text: unknown) => string[];
export declare const discoveryExactTerm: (text: unknown) => string | null;
export declare const discoveryCategoryTerm: (id: number) => string;
export declare const discoveryKeywords: (raw: unknown) => string[];
export declare const discoveryCategoryIds: (raw: unknown) => number[];
export interface DiscoveryDocument {
    name: string;
    description?: string | null;
    keywords?: string[] | null;
    category_ids?: number[] | null;
}
export interface DiscoveryTermRow {
    term: string;
    weight: number;
}
export declare const discoveryTerms: (document: DiscoveryDocument) => DiscoveryTermRow[];
export declare const sameDiscoveryTerms: (a: DiscoveryTermRow[], b: DiscoveryTermRow[]) => boolean;
export interface DiscoveryQuery {
    words: string[];
    exact: string | null;
}
export declare const discoveryQuery: (raw: unknown) => DiscoveryQuery;
export declare const discoveryPrefixRange: (word: string) => [string, string];
export interface RankedDiscoveryEntry {
    id: string;
    exact: boolean;
    weight?: number;
    member_count: number;
    active_at: number | null;
}
export declare const isRecentlyActive: (activeAt: number | null, now?: number) => boolean;
export declare const compareDiscovery: (now?: number) => (a: RankedDiscoveryEntry, b: RankedDiscoveryEntry) => number;
export declare const DISCOVERY_SORTS: readonly ["relevance", "active", "members", "newest"];
export type DiscoverySort = (typeof DISCOVERY_SORTS)[number];
export declare const discoverySort: (raw: unknown) => DiscoverySort;
export interface SortableDiscoveryEntry extends RankedDiscoveryEntry {
    presence_count: number;
    created_at: number;
}
export declare const compareDiscoveryBy: (sort: DiscoverySort, now?: number) => (a: SortableDiscoveryEntry, b: SortableDiscoveryEntry) => number;
export declare const canonicalCreatedAt: (canonical: string) => number;
export interface RemoteDiscoveryEntry {
    id: string;
    name: string;
    description: string;
    instance?: string;
    keywords?: string[];
    category_ids?: number[];
    member_count: number;
    presence_count?: number | null;
    active_at?: string | null;
}
export declare class RemoteDiscoveryIndex<T extends RemoteDiscoveryEntry> {
    readonly entries: T[];
    private readonly terms;
    private readonly postings;
    constructor(entries: T[]);
    private lowerBound;
    private prefixMatches;
    instanceCounts(): Map<string, number>;
    search(options: {
        query?: unknown;
        categoryIds?: number[];
        instance?: string | null;
        sort?: DiscoverySort;
        offset?: number;
        limit?: number;
        now?: number;
    }): {
        total: number;
        entries: T[];
        instanceCounts: Record<string, number> | null;
    };
}
export interface LocalDiscoveryGuild {
    features: string[];
    discovery_excluded?: boolean | null;
    federated_instance?: string | null;
}
export declare const isLocallyDiscoverable: (guild: LocalDiscoveryGuild, showAllGuilds: boolean) => boolean;
//# sourceMappingURL=DiscoverySearch.d.ts.map