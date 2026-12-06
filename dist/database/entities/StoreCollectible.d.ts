import { BaseClass, BaseClassWithoutId } from "./BaseClass";
export declare class StorePack extends BaseClass {
    name: string;
    summary: string;
    banner_hash?: string | null;
    logo_hash?: string | null;
    position: number;
    created_at: Date;
}
export interface StoreItemData {
    assets?: Record<string, string>;
    palette?: string;
    duration?: number;
    loop?: boolean;
    overflow_top?: number;
    overflow_bottom?: number;
    layers?: {
        id: string;
        order: "front" | "back";
        anchor: "top" | "bottom";
    }[];
}
export declare class StoreItem extends BaseClass {
    pack_id: string;
    pack: StorePack;
    type: number;
    name: string;
    summary: string;
    label: string;
    data: StoreItemData;
    position: number;
    created_at: Date;
}
export declare class StoreHiddenPack extends BaseClassWithoutId {
    sku_id: string;
    hidden: boolean;
    customization: StoreBuiltinPackMetadata;
}
export interface StoreBuiltinPackMetadata {
    name?: string;
    summary?: string;
    position?: number;
    banner_hash?: string;
    logo_hash?: string;
}
//# sourceMappingURL=StoreCollectible.d.ts.map