"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SingletonCache = void 0;
const Timespan_1 = require("./Timespan");
const Sleep_1 = require("./Sleep");
class SingletonCache {
    expiry;
    lastUpdated = new Date(0);
    isLocked = false;
    cachedValue;
    constructor(expiry) {
        this.expiry = expiry;
    }
    async getOrUpdate(factory) {
        if (new Timespan_1.TimeSpan(this.lastUpdated.getTime(), Date.now()).totalMillis < this.expiry.totalMillis)
            return this.cachedValue;
        if (this.isLocked) {
            // avoid running the factory twice (async)
            while (this.isLocked)
                await (0, Sleep_1.sleep)(50);
            return this.cachedValue;
        }
        this.isLocked = true;
        try {
            const result = await factory();
            this.cachedValue = result;
            return result;
        }
        catch (e) {
            console.error(`[SingletonCache] Factory method failed, returning stale value:`, e);
            return this.cachedValue;
        }
        finally {
            this.isLocked = false;
        }
    }
}
exports.SingletonCache = SingletonCache;
//# sourceMappingURL=SingletonCache.js.map