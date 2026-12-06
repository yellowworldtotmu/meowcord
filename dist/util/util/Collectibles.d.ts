export declare enum CollectibleItemType {
    AVATAR_DECORATION = 0,
    PROFILE_EFFECT = 1,
    NAMEPLATE = 2,
    PROFILE_FRAME = 3,
    BUNDLE = 1000,
    VARIANTS_GROUP = 3000
}
export interface CollectibleItem {
    type: CollectibleItemType;
    sku_id: string;
    id?: string;
    asset?: string;
    label?: string;
    palette?: string;
    [key: string]: unknown;
}
export interface CollectibleProduct {
    sku_id: string;
    name: string;
    type: CollectibleItemType;
    items: CollectibleItem[];
    category_sku_id?: string;
    bundled_products?: CollectibleProduct[];
    variants?: CollectibleProduct[];
    [key: string]: unknown;
}
export interface CollectibleCategory {
    sku_id: string;
    name: string;
    summary?: string;
    store_listing_id?: string;
    hero_ranking?: string[];
    products: CollectibleProduct[];
    [key: string]: unknown;
}
type Catalog = {
    categories: CollectibleCategory[];
    products: Map<string, CollectibleProduct>;
    items: Map<string, CollectibleItem>;
    builtin?: CollectibleCategory[];
};
export type BuiltinCollectibleOverride = {
    name?: string;
    summary?: string;
    position?: number;
    banner_url?: string;
    logo_url?: string;
};
export type CustomCollectibles = {
    categories: CollectibleCategory[];
    hidden: string[];
    overrides?: Record<string, BuiltinCollectibleOverride>;
};
type RefreshStatus = {
    at: string;
    ok: boolean;
    categories?: number;
    products?: number;
    error?: string;
};
declare const refresh: () => Promise<RefreshStatus> | Promise<{
    at: string;
    ok: false;
    error: string;
}>;
export type CollectibleSearchItemType = "AVATAR_DECORATION" | "PROFILE_EFFECT" | "NAMEPLATE" | "PROFILE_FRAME" | "BUNDLE";
export interface CollectibleSearchOptions {
    item_types?: string[];
    search?: string;
    sort_type?: string;
    sort_direction?: string;
    offset?: number;
    limit?: number;
    first_party?: boolean;
}
export declare const Collectibles: {
    get: () => Promise<Catalog>;
    refresh: typeof refresh;
    setCustomSource(source: () => Promise<CustomCollectibles>): void;
    /** Rebuilds the catalog from the cached files, for when the custom packs change. */
    reload(): void;
    status(): Promise<{
        catalog: {
            url: string | null;
            external_refresh_enabled: boolean;
            file: string;
            size: number | null;
            updated_at: string | null;
        };
        effects: {
            url: string | null;
            external_refresh_enabled: boolean;
            file: string;
            size: number | null;
            updated_at: string | null;
        };
        refresh_interval_hours: number;
        loaded: {
            categories: number;
            products: number;
            items: number;
        } | null;
        last_refresh: RefreshStatus | null;
    }>;
    categories(): Promise<CollectibleCategory[]>;
    /** Every pack of the mirrored catalog, including hidden ones. */
    builtinCategories(): Promise<CollectibleCategory[]>;
    product(sku_id: string): Promise<CollectibleProduct | undefined>;
    item(sku_id: string, type: CollectibleItemType): Promise<CollectibleItem | undefined>;
    grantable(sku_id: string): Promise<string[]>;
    /** The shop's search and browse tabs: listed products filtered and sorted, as SKU ids the client looks up in what it loaded. */
    search(options: CollectibleSearchOptions): Promise<{
        skus: string[];
        pagination: {
            offset: number;
            limit: number;
            total: number;
            has_more: boolean;
        };
    }>;
    shop(): Promise<{
        shop_blocks: ({
            type: number;
            category_sku_id: string;
            category_store_listing_id: string;
            name: string;
            title: {};
            summary: string;
            ranked_sku_ids: string[];
            unpublished_at: null;
            banner_text_color: {} | null;
            hero_banner_url: {} | null;
            hero_banner_animated_url: {} | null;
            hero_logo_url: {} | null;
            mobile_hero_url: {} | null;
            banner_display_config: {} | null;
            logo_display_config: {} | null;
            subblocks?: undefined;
            sorted_sku_ids?: undefined;
        } | {
            category_sku_id?: undefined;
            category_store_listing_id?: undefined;
            name?: undefined;
            title?: undefined;
            summary?: undefined;
            unpublished_at?: undefined;
            banner_text_color?: undefined;
            hero_banner_url?: undefined;
            hero_banner_animated_url?: undefined;
            hero_logo_url?: undefined;
            mobile_hero_url?: undefined;
            banner_display_config?: undefined;
            logo_display_config?: undefined;
            type: number;
            subblocks: {
                type: number;
                category_store_listing_id: string;
                category_sku_id: string;
                name: string;
                unpublished_at: null;
                body_text: string | null;
                banner_text_color: null;
                banner_url: unknown;
                asset_url: {} | null;
            }[];
            ranked_sku_ids?: undefined;
            sorted_sku_ids?: undefined;
        } | {
            category_sku_id?: undefined;
            category_store_listing_id?: undefined;
            name?: undefined;
            title?: undefined;
            summary?: undefined;
            unpublished_at?: undefined;
            banner_text_color?: undefined;
            hero_banner_url?: undefined;
            hero_banner_animated_url?: undefined;
            hero_logo_url?: undefined;
            mobile_hero_url?: undefined;
            banner_display_config?: undefined;
            logo_display_config?: undefined;
            subblocks?: undefined;
            type: number;
            ranked_sku_ids: string[];
            sorted_sku_ids: {
                recommended: null;
                popular: string[];
            };
        })[];
        categories: CollectibleCategory[];
    }>;
};
export {};
//# sourceMappingURL=Collectibles.d.ts.map