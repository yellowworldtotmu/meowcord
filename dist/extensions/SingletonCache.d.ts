import { TimeSpan } from "./Timespan";
export declare class SingletonCache<T> {
    private expiry;
    private lastUpdated;
    private isLocked;
    private cachedValue;
    constructor(expiry: TimeSpan);
    getOrUpdate(factory: () => Promise<T>): Promise<T>;
}
//# sourceMappingURL=SingletonCache.d.ts.map