"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GifProviderManager = void 0;
const tslib_1 = require("tslib");
const util_1 = require("@spacebar/util");
const KlipyGifProvider_1 = tslib_1.__importDefault(require("./providers/KlipyGifProvider"));
const TenorGifProvider_1 = tslib_1.__importDefault(require("./providers/TenorGifProvider"));
const PROVIDERS = [KlipyGifProvider_1.default, TenorGifProvider_1.default];
class GifProviderManager {
    static _providers = new Map();
    static async init() {
        if (!util_1.Config.get().integrations.gifs.enabled) {
            this._providers.clear();
            return;
        }
        const providers = new Map();
        console.log("[GifProviderManager] Initialising providers...");
        for (const Provider of PROVIDERS) {
            const provider = new Provider();
            console.log(`[GifProviderManager] Got provider with id ${provider.id}, calling init...`);
            try {
                await provider.init();
            }
            catch {
                provider.available = false;
            }
            console.log(`[GifProviderManager] Initialized '${provider.id}' - Available:`, provider.available);
            if (provider.available)
                providers.set(provider.id, provider);
            console.log(`[GifProviderManager] Initialized`, providers.size, "/", PROVIDERS.length, "GIF providers...");
        }
        this._providers = providers;
        console.log("[GifProviderManager] Ready with", this._providers.size, "available providers!");
    }
    static getProvider(id) {
        if (!util_1.Config.get().integrations.gifs.enabled)
            throw new Error("External GIF providers are disabled by instance policy");
        if (this._providers.has(id))
            return this._providers.get(id);
        throw new Error(`Unknown GIF provider, or it is not enabled: ${id}, known GIF providers: ${Array.from(this._providers.keys()).join(", ")}`);
    }
    static findProvider(id) {
        if (!util_1.Config.get().integrations.gifs.enabled)
            return undefined;
        return this._providers.get(id || util_1.Config.get().integrations.gifs.defaultProvider);
    }
    static getProviders() {
        if (!util_1.Config.get().integrations.gifs.enabled)
            return {};
        const providers = {};
        for (const [id, provider] of this._providers) {
            providers[id] = {
                available: provider.available,
            };
        }
        return providers;
    }
}
exports.GifProviderManager = GifProviderManager;
//# sourceMappingURL=GifProviderManager.js.map