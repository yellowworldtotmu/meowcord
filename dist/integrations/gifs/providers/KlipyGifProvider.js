"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const util_1 = require("@spacebar/util");
const GifCache_1 = require("../GifCache");
const GifRequest_1 = require("../GifRequest");
const TRENDING_CATEGORIES_CACHE_DURATION = 24 * 60 * 60 * 1000;
const TRENDING_GIFS_CACHE_DURATION = 60 * 60 * 1000;
class KlipyGifProvider {
    id = "klipy";
    available = true;
    #apiKey;
    #trendingCategoryCache = new Map();
    #trendingGifsCache = new Map();
    async init() {
        if (!util_1.Config.get().integrations.gifs.klipy.enabled) {
            this.available = false;
            return;
        }
        let apiKey = util_1.Config.get().integrations.gifs.klipy.apiKey;
        if (!apiKey) {
            const path = util_1.Config.get().integrations.gifs.klipy.apiKeyPath;
            if (!(path && (await promises_1.default.stat(path).catch(() => undefined)))) {
                console.warn("[KlipyGifProvider] Klipy integration is enabled but no API key was provided, disabling...");
                this.available = false;
                return;
            }
            apiKey = (await promises_1.default.readFile(path, "utf-8")).trim();
        }
        this.#apiKey = apiKey;
    }
    async search(query) {
        query.media_format ??= "gif";
        query.locale ??= "en";
        const limit = (0, GifRequest_1.gifLimit)(query.limit, 50);
        const params = new URLSearchParams({
            q: query.q,
            locale: query.locale,
            per_page: String(limit),
        });
        const responseData = await (0, GifRequest_1.requestGifJson)(`https://api.klipy.com/api/v1/${encodeURIComponent(this.#apiKey)}/gifs/search?${params}`, "Klipy");
        if (!responseData?.result || !Array.isArray(responseData.data?.data))
            throw new Error("Invalid Klipy response");
        return responseData.data.data.slice(0, limit).map((result) => this.convertGifResult(result, query.media_format));
    }
    async getTrendingCategories(query) {
        const key = query.locale || "en";
        if (!this.#trendingCategoryCache.has(key)) {
            if (this.#trendingCategoryCache.size >= 16)
                this.#trendingCategoryCache.clear();
            this.#trendingCategoryCache.set(key, new GifCache_1.GifCache(TRENDING_CATEGORIES_CACHE_DURATION));
        }
        return await this.#trendingCategoryCache.get(key).getOrUpdate(async () => {
            query.locale ??= "en";
            const responseData = await (0, GifRequest_1.requestGifJson)(`https://api.klipy.com/api/v1/${encodeURIComponent(this.#apiKey)}/gifs/categories?locale=${encodeURIComponent(query.locale)}`, "Klipy");
            if (!responseData?.result || !Array.isArray(responseData.data?.categories))
                throw new Error("Invalid Klipy response");
            return responseData.data.categories.slice(0, 100).map((x) => {
                if (!x || !(0, GifRequest_1.gifText)(x.query) || !(0, GifRequest_1.gifUrl)(x.preview_url))
                    throw new Error("Invalid Klipy category");
                return { name: x.query, src: x.preview_url };
            });
        });
    }
    async getTrendingGifs(query) {
        const key = `${query.locale || "en"}:${query.media_format || "gif"}`;
        if (!this.#trendingGifsCache.has(key)) {
            if (this.#trendingGifsCache.size >= 16)
                this.#trendingGifsCache.clear();
            this.#trendingGifsCache.set(key, new GifCache_1.GifCache(TRENDING_GIFS_CACHE_DURATION));
        }
        return await this.#trendingGifsCache.get(key).getOrUpdate(async () => {
            query.locale ??= "en";
            const responseData = await (0, GifRequest_1.requestGifJson)(`https://api.klipy.com/api/v1/${encodeURIComponent(this.#apiKey)}/gifs/trending?locale=${encodeURIComponent(query.locale)}&per_page=50`, "Klipy");
            if (!responseData?.result || !Array.isArray(responseData.data?.data))
                throw new Error("Invalid Klipy response");
            return responseData.data.data.slice(0, 50).map((result) => this.convertGifResult(result, query.media_format));
        });
    }
    convertGifResult(result, media_format) {
        const format = media_format === "tinywebp" ? "webp" : media_format === "webm" ? "webm" : media_format === "gif" ? "gif" : "mp4";
        if (!result || !Number.isSafeInteger(result.id) || result.id < 0 || !(0, GifRequest_1.gifText)(result.title, 512) || !(0, GifRequest_1.gifText)(result.slug) || !result.file)
            throw new Error("Invalid Klipy media");
        const media = result.file.sm ?? result.file.md ?? result.file.hd;
        const gif = result.file.hd?.gif ?? media?.gif;
        const selected = media?.[format] ?? media?.mp4 ?? gif;
        if (!gif || !selected || !(0, GifRequest_1.gifUrl)(gif.url) || !(0, GifRequest_1.gifUrl)(selected.url) || !(0, GifRequest_1.gifDimension)(selected.width) || !(0, GifRequest_1.gifDimension)(selected.height))
            throw new Error("Invalid Klipy media");
        return {
            id: result.id.toString(),
            title: result.title,
            url: "https://klipy.com/gifs/" + result.slug,
            src: selected.url,
            gif_src: gif.url,
            width: selected.width,
            height: selected.height,
            preview: gif.url,
        };
    }
}
exports.default = KlipyGifProvider;
//# sourceMappingURL=KlipyGifProvider.js.map