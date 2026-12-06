export declare class BrandAssetCache<T> {
    private readonly capacity;
    private readonly concurrency;
    private readonly entries;
    private active;
    constructor(capacity?: number, concurrency?: number);
    get(key: string, load: () => Promise<T | null>): Promise<T | null>;
}
//# sourceMappingURL=BrandAssetCache.d.ts.map