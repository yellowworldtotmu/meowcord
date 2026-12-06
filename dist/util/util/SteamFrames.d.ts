export declare const STEAM_SKU_BASE = 8000000000000000000n;
export declare const STEAM_CATEGORY_SKU: string;
export declare const STEAM_ART_ORIGIN = "https://shared.fastly.steamstatic.com";
export declare const STEAM_ART_PATH = "/community_assets/images/items/";
export declare const STEAM_FRAMES_FILE: string;
export interface SteamFrameRecord {
    defid: number;
    appid: number;
    name: string;
    description?: string;
    animated: boolean;
    image: string;
    still: string;
    created: number;
}
export interface SteamFrame extends SteamFrameRecord {
    sku_id: string;
    asset: string;
    app: string;
}
export interface SteamFrameCatalog {
    apps: Record<string, string>;
    frames: SteamFrameRecord[];
}
type Index = {
    frames: SteamFrame[];
    bySku: Map<string, SteamFrame>;
    byAsset: Map<string, SteamFrame>;
};
export declare const steamFrameSku: (defid: number) => string;
export declare const steamFrameAsset: (frame: Pick<SteamFrameRecord, "appid" | "image" | "still" | "animated">) => string;
export declare function indexSteamFrames(catalog: SteamFrameCatalog): Index;
export declare const isSteamSku: (sku: string) => boolean;
export declare const steamFrameBySku: (sku: string) => SteamFrame | undefined;
export declare const steamFrameByAsset: (asset: string) => SteamFrame | undefined;
export declare const steamFrameArtUrl: (frame: SteamFrame, slot: "animated" | "static") => string;
export declare const steamFrameRecency: (sku: string) => bigint | undefined;
export declare function steamFrameCategory(frames?: SteamFrame[]): {
    sku_id: string;
    name: string;
    summary: string;
    store_listing_id: string;
    styles: {
        background_colors: number[];
        button_colors: number[];
        confetti_colors: number[];
    };
    hero_ranking: string[];
    products: {
        sku_id: string;
        store_listing_id: string;
        name: string;
        summary: string;
        styles: {
            background_colors: number[];
            button_colors: number[];
            confetti_colors: number[];
        };
        preview_assets: null;
        items: {
            type: number;
            sku_id: string;
            asset: string;
            label: string;
        }[];
        type: number;
        premium_type: number;
        hide_badge: boolean;
        unpublished_at: null;
        category_sku_id: string;
        prices: {
            "0": {
                country_prices: {
                    country_code: string;
                    prices: {
                        amount: number;
                        currency: string;
                        exponent: number;
                    }[];
                };
            };
            "4": {
                country_prices: {
                    country_code: string;
                    prices: {
                        amount: number;
                        currency: string;
                        exponent: number;
                    }[];
                };
            };
        };
        google_sku_ids: {};
        is_first_party: boolean;
        steam_app: string;
    }[];
    hero_banner_url: string;
    catalog_banner_url: string;
    featured_block_url: string;
    mobile_banner_url: string;
    logo_url: string;
    hero_logo_url: string;
    pdp_bg_url: null;
    mobile_bg_url: null;
    unpublished_at: null;
};
export {};
//# sourceMappingURL=SteamFrames.d.ts.map