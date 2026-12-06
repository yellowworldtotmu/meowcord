"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExternalRequestConfiguration = void 0;
exports.isDiscordDecorationAsset = isDiscordDecorationAsset;
exports.allowsCdnUpstream = allowsCdnUpstream;
class ExternalRequestConfiguration {
    discordDecorations = true;
    discordAssetFallback = true;
    discordClientAssets = true;
    discordGames = true;
    discordTemplates = true;
    discordStickerPacks = true;
    discordBadDomains = true;
    steamAssetFallback = true;
    thirdParty = false;
}
exports.ExternalRequestConfiguration = ExternalRequestConfiguration;
function isDiscordDecorationAsset(pathname) {
    return ["/avatar-decoration-presets/", "/assets/collectibles/", "/assets/profile_effects/", "/media/v1/collectibles-shop/"].some((prefix) => pathname.startsWith(prefix) && pathname.length > prefix.length);
}
function allowsCdnUpstream(policy, raw) {
    try {
        const url = new URL(raw);
        if (url.protocol !== "https:" || url.username || url.password || url.port || /%2f|%5c/i.test(url.pathname))
            return false;
        if (url.hostname === "shared.fastly.steamstatic.com")
            return /^\/community_assets\/images\/items\/\d{1,10}\/[0-9a-f]{40}\.(?:png|apng|jpg|gif)$/.test(url.pathname) ? policy.steamAssetFallback : policy.thirdParty;
        if (url.hostname !== "cdn.discordapp.com")
            return policy.thirdParty;
        if (/^\/stickers\/\d+\.(?:png|json|gif)$/.test(url.pathname))
            return policy.discordStickerPacks;
        return isDiscordDecorationAsset(url.pathname) ? policy.discordDecorations : policy.discordAssetFallback;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=ExternalRequestConfiguration.js.map