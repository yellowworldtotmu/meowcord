"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const util_1 = require("@spacebar/util");
const GifRequest_1 = require("../GifRequest");
const GifCache_1 = require("../GifCache");
class TenorGifProvider {
    id = "tenor";
    available = false;
    key = "";
    trendingGifs = new Map();
    trendingCategories = new Map();
    cached(cache, key, duration, factory) {
        if (!cache.has(key)) {
            if (cache.size >= 16)
                cache.clear();
            cache.set(key, new GifCache_1.GifCache(duration));
        }
        return cache.get(key).getOrUpdate(factory);
    }
    async init() {
        const config = util_1.Config.get().integrations.gifs.tenor;
        this.key = config.apiKey || (config.apiKeyPath ? await promises_1.default.readFile(config.apiKeyPath, "utf8").catch(() => "") : "");
        this.key = this.key.trim();
        this.available = config.enabled && !!this.key;
    }
    async request(endpoint, params) {
        const data = await (0, GifRequest_1.requestGifJson)(`https://api.tenor.com/v1/${endpoint}?${new URLSearchParams({ key: this.key, ...params })}`, "Tenor");
        if (!data || typeof data !== "object")
            throw new Error("Invalid Tenor response");
        if (endpoint === "categories") {
            if (!Array.isArray(data.tags))
                throw new Error("Invalid Tenor response");
        }
        else if (!Array.isArray(data.results))
            throw new Error("Invalid Tenor response");
        return data;
    }
    convert(item, format) {
        if (!item || !(0, GifRequest_1.gifText)(item.id) || !item.id || !(0, GifRequest_1.gifText)(item.title || item.h1_title || "", 512) || !(0, GifRequest_1.gifUrl)(item.itemurl))
            throw new Error("Invalid Tenor media");
        const media = item.media?.[0];
        const gif = media?.gif;
        const selected = media?.[format === "gif" ? "gif" : format === "tinywebp" ? "webp" : "tinywebm"] || media?.mp4 || gif;
        if (!gif || !selected)
            return [];
        if (!(0, GifRequest_1.gifUrl)(gif.url) || !(0, GifRequest_1.gifUrl)(selected.url) || !(0, GifRequest_1.gifDimension)(selected.dims?.[0]) || !(0, GifRequest_1.gifDimension)(selected.dims?.[1]) || (selected.preview && !(0, GifRequest_1.gifUrl)(selected.preview)))
            throw new Error("Invalid Tenor media");
        return [
            {
                id: item.id,
                title: item.title || item.h1_title || "",
                url: item.itemurl,
                src: selected.url,
                gif_src: gif.url,
                width: selected.dims[0],
                height: selected.dims[1],
                preview: selected.preview || gif.url,
            },
        ];
    }
    async search(query) {
        const limit = (0, GifRequest_1.gifLimit)(query.limit, 50);
        const data = await this.request("search", {
            q: query.q,
            limit: String(limit),
            locale: query.locale || "en_US",
        });
        return data.results.slice(0, limit).flatMap((item) => this.convert(item, query.media_format));
    }
    async getTrendingGifs(query) {
        const locale = query.locale || "en_US";
        const format = query.media_format || "gif";
        return this.cached(this.trendingGifs, `${locale}:${format}`, 60 * 60 * 1000, async () => {
            const data = await this.request("trending", { limit: "50", locale });
            return data.results.slice(0, 50).flatMap((item) => this.convert(item, format));
        });
    }
    async getTrendingCategories(query) {
        const locale = query.locale || "en_US";
        return this.cached(this.trendingCategories, locale, 24 * 60 * 60 * 1000, async () => {
            const data = await this.request("categories", { type: "featured", locale });
            return data.tags.slice(0, 100).map((tag) => {
                if (!tag || !(0, GifRequest_1.gifText)(tag.searchterm) || !(0, GifRequest_1.gifUrl)(tag.image))
                    throw new Error("Invalid Tenor category");
                return { name: tag.searchterm, src: tag.image };
            });
        });
    }
    async suggest(query) {
        const limit = (0, GifRequest_1.gifLimit)(query.limit, 10);
        const data = await this.request("search_suggestions", {
            q: query.q,
            limit: String(limit),
            locale: query.locale || "en_US",
        });
        const suggestions = data.results.slice(0, limit);
        if (!suggestions.every((value) => (0, GifRequest_1.gifText)(value)))
            throw new Error("Invalid Tenor suggestions");
        return suggestions;
    }
}
exports.default = TenorGifProvider;
//# sourceMappingURL=TenorGifProvider.js.map