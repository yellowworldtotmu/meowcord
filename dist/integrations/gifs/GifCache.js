"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GifCache = void 0;
class GifCache {
    duration;
    expires = 0;
    value;
    pending;
    constructor(duration) {
        this.duration = duration;
    }
    getOrUpdate(factory) {
        if (this.expires > Date.now())
            return Promise.resolve(this.value);
        if (this.pending)
            return this.pending;
        this.pending = factory()
            .then((value) => {
            this.value = value;
            this.expires = Date.now() + this.duration;
            return value;
        })
            .finally(() => {
            this.pending = undefined;
        });
        return this.pending;
    }
}
exports.GifCache = GifCache;
//# sourceMappingURL=GifCache.js.map