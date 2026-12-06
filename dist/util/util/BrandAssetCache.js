"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrandAssetCache = void 0;
class BrandAssetCache {
    capacity;
    concurrency;
    entries = new Map();
    active = 0;
    constructor(capacity = 16, concurrency = 4) {
        this.capacity = capacity;
        this.concurrency = concurrency;
    }
    get(key, load) {
        const cached = this.entries.get(key);
        if (cached) {
            this.entries.delete(key);
            this.entries.set(key, cached);
            return cached.pending;
        }
        if (this.active >= this.concurrency)
            return Promise.resolve(null);
        if (this.entries.size >= this.capacity) {
            const oldest = [...this.entries].find(([, entry]) => entry.settled);
            if (!oldest)
                return Promise.resolve(null);
            this.entries.delete(oldest[0]);
        }
        this.active++;
        const entry = {
            settled: false,
            pending: Promise.resolve()
                .then(load)
                .catch(() => null)
                .then((asset) => {
                this.active--;
                entry.settled = true;
                if (asset === null && this.entries.get(key) === entry)
                    this.entries.delete(key);
                return asset;
            }),
        };
        this.entries.set(key, entry);
        return entry.pending;
    }
}
exports.BrandAssetCache = BrandAssetCache;
//# sourceMappingURL=BrandAssetCache.js.map