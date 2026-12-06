import { CollectibleProduct } from "@spacebar/util";
export declare function remoteCollectibleProduct(sku: string): Promise<CollectibleProduct | null>;
export declare function remoteDecorationFor(instance: string, sku: string): Promise<{
    asset: string;
    sku_id: string;
} | undefined>;
//# sourceMappingURL=remoteCollectibles.d.ts.map