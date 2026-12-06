import { Guild } from "@spacebar/database";
import { DiscoveryTermRow } from "@spacebar/util";
export declare const discoveryMetadata: (guild: Guild) => {
    primary_category_id: number;
    keywords: string[] | null;
    emoji_discoverability_enabled: boolean;
    partner_actioned_timestamp: null;
    partner_application_timestamp: null;
    is_published: boolean;
    reasons_to_join: {
        reason: string;
        emoji_id?: string | null;
        emoji_name?: string | null;
    }[];
    social_links: string[] | null;
    about: string | null;
    category_ids: number[];
};
export declare const discoveryMetadataResponse: (guild: Guild) => {
    primary_category_id: number;
    keywords: string[] | null;
    emoji_discoverability_enabled: boolean;
    partner_actioned_timestamp: null;
    partner_application_timestamp: null;
    is_published: boolean;
    reasons_to_join: {
        reason: string;
        emoji_id?: string | null;
        emoji_name?: string | null;
    }[];
    social_links: string[] | null;
    about: string | null;
    category_ids: number[];
    guild_id: string;
};
export declare const DISCOVERY_MAX_LIMIT = 48;
export declare function discoveryPage(query: {
    offset?: unknown;
    limit?: unknown;
}, defaultLimit?: number): {
    offset: number;
    limit: number;
};
export declare function discoveryCategories(raw: unknown): number[];
export declare function hiddenDiscoveryGuildIds(userId: string): Promise<string[]>;
export declare function toDiscoveryList(guilds: Guild[]): Promise<import("../../../schemas").DiscoverableGuild[]>;
export interface LocalDiscoveryOptions {
    query?: unknown;
    categoryIds?: number[];
    offset: number;
    limit: number;
    hiddenIds?: string[];
    now?: number;
}
export declare function searchLocalDiscovery(options: LocalDiscoveryOptions): Promise<{
    total: number;
    guilds: Guild[];
}>;
export declare function localDiscoveryCategoryCounts(options: {
    query?: unknown;
    hiddenIds?: string[];
}): Promise<{
    id: number;
    count: number;
}[]>;
type IndexableGuild = Pick<Guild, "id" | "name" | "description" | "features" | "discovery_excluded" | "federated_instance" | "primary_category_id" | "discovery_metadata">;
export declare const guildDiscoveryTerms: (guild: IndexableGuild, showAllGuilds?: boolean) => DiscoveryTermRow[];
export declare function indexDiscoveryGuild(guildId: string): Promise<void>;
export declare const reindexDiscoverySoon: (guildId: string) => void;
export declare function reindexDiscovery(until?: number): Promise<number>;
export declare const runDiscoveryIndex: () => Promise<import("@spacebar/database").JobLeaseResult<number>>;
export declare function startDiscoveryIndexer(): void;
export {};
//# sourceMappingURL=Discovery.d.ts.map