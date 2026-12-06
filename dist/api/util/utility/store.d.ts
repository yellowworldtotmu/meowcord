import type { EntityManager } from "typeorm";
import { StoreItem, StorePack } from "@spacebar/database";
import { CollectibleItem, CollectibleItemType, CollectibleProduct } from "@spacebar/util";
export declare const STORE_ITEM_TYPES: CollectibleItemType[];
export declare const NAMEPLATE_PALETTES: string[];
export declare const FRAME_INNER_WIDTH = 1200;
export declare const FRAME_OVERFLOW_HORIZONTAL = 56;
export declare const EFFECT_WIDTH = 450;
export declare const EFFECT_HEIGHT = 880;
/** Uploads a data: URI to media/v1/collectibles-shop/<path>; returns its hash and type. */
export declare function uploadStoreArt(path: string, dataUri: string, field: string): Promise<{
    hash: string;
    contentType: string;
}>;
export declare const isAnimatedArt: (dataUri: string) => boolean;
export declare const deleteStoreArt: (path: string) => Promise<unknown>;
/** Where each uploaded slot of an item lives under its SKU; frame layers go where the client asks, <sku>/<layer id>/static. */
export declare const artPath: (item: Pick<StoreItem, "id">, slot: string) => string;
export declare const freeProduct: (product: {
    sku_id: string;
    name: string;
    summary: string;
    type: CollectibleItemType;
    category_sku_id?: string;
}, catalogItem: CollectibleItem) => CollectibleProduct;
export declare const packArtUrl: (pack: StorePack, slot: "banner" | "logo") => string | null;
export declare const sortStoreByPosition: <T extends {
    id: string;
    position: number;
    created_at: Date;
}>(a: T, b: T) => number;
/** Whether a store item has the art it needs to show up in the shop. */
export declare const storeItemComplete: (item: StoreItem) => boolean;
export type StoreArtInput = Partial<Record<"image" | "static" | "motion" | "effect" | "thumbnail" | "reduced" | FrameSlot, string | null>>;
type FrameSlot = "front_top" | "front_bottom" | "back_top" | "back_bottom";
/** Uploads or removes the art in \`art\` for the item's type, updating item.data. */
export declare function applyStoreArt(item: StoreItem, art?: StoreArtInput): Promise<void>;
/** Refuses art changes that would leave the item without its main art, before anything is deleted. */
export declare function assertKeepsMainArt(item: StoreItem, art?: StoreArtInput): void;
/** Removes every uploaded file of an item. */
export declare function deleteStoreArtPaths(paths: Iterable<string>): Promise<void>;
export declare const deleteAllStoreArt: (item: StoreItem) => Promise<void>;
/** Deletes pack art with one concurrency budget for the entire pack. */
export declare function deleteStorePackArt(pack: StorePack, items: StoreItem[]): Promise<void>;
export declare function serializeStoreItem(item: StoreItem): {
    id: string;
    pack_id: string;
    type: number;
    name: string;
    summary: string;
    label: string;
    palette: string | null;
    duration: number | null;
    loop: boolean;
    overflow_top: number | null;
    overflow_bottom: number | null;
    position: number;
    art: Record<string, string | null>;
    complete: boolean;
};
/** Group and sort once when serializing a collection of packs. */
export declare function groupStoreItems(items: StoreItem[]): Map<string, StoreItem[]>;
export declare const serializeStorePack: (pack: StorePack, items?: StoreItem[] | Map<string, StoreItem[]>) => {
    id: string;
    name: string;
    summary: string;
    position: number;
    banner: string | null;
    logo: string | null;
    created_at: Date;
    items: {
        id: string;
        pack_id: string;
        type: number;
        name: string;
        summary: string;
        label: string;
        palette: string | null;
        duration: number | null;
        loop: boolean;
        overflow_top: number | null;
        overflow_bottom: number | null;
        position: number;
        art: Record<string, string | null>;
        complete: boolean;
    }[];
};
/** Sets an item's type-specific settings from a create or update body. */
export declare function applyStoreItemSettings(item: StoreItem, body: {
    palette?: string;
    duration?: number;
    loop?: boolean;
    overflow_top?: number;
    overflow_bottom?: number;
}): void;
export declare function clearStoreSelections(manager: EntityManager, skuIds: string[]): Promise<void>;
export {};
//# sourceMappingURL=store.d.ts.map