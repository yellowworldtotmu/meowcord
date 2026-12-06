export interface ImageAssetLimits {
    maxBytes?: number;
    timeoutMs?: number;
    maxSide?: number;
    maxPixels?: number;
}
export declare function readBrandAssetFile(file: string, limits?: ImageAssetLimits): Promise<Buffer | null>;
export declare function withinBrandImageLimits(data: Buffer, limits?: ImageAssetLimits): boolean;
export declare function fetchBrandAsset(url: string, requireImageType?: boolean, limits?: ImageAssetLimits): Promise<{
    data: Buffer;
    type: string;
} | null>;
//# sourceMappingURL=BrandAssetRequest.d.ts.map