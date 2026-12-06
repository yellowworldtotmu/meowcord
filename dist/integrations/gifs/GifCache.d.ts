export declare class GifCache<T> {
    private duration;
    private expires;
    private value;
    private pending?;
    constructor(duration: number);
    getOrUpdate(factory: () => Promise<T>): Promise<T>;
}
//# sourceMappingURL=GifCache.d.ts.map