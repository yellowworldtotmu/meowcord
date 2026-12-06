import { CollectibleItemType } from "@spacebar/util";
export declare const listCollectiblePurchases: (user_id: string) => Promise<{
    sku_id: string;
    name: string;
    type: CollectibleItemType;
    items: import("@spacebar/util").CollectibleItem[];
    category_sku_id?: string;
    bundled_products?: import("@spacebar/util").CollectibleProduct[];
    variants?: import("@spacebar/util").CollectibleProduct[];
    purchased_at: string;
    purchase_type: number;
    expires_at: null;
}[]>;
export declare const grantCollectible: (user_id: string, sku_id: string) => Promise<{
    sku_id: string;
    name: string;
    type: CollectibleItemType;
    items: import("@spacebar/util").CollectibleItem[];
    category_sku_id?: string;
    bundled_products?: import("@spacebar/util").CollectibleProduct[];
    variants?: import("@spacebar/util").CollectibleProduct[];
    purchased_at: string;
    purchase_type: number;
    expires_at: null;
}[]>;
//# sourceMappingURL=collectiblePurchases.d.ts.map