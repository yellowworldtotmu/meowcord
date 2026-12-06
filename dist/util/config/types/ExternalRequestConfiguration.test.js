"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const ExternalRequestConfiguration_1 = require("./ExternalRequestConfiguration");
(0, node_test_1.test)("defaults proxy Discord assets and keep unrelated third parties opt-in", () => {
    const policy = new ExternalRequestConfiguration_1.ExternalRequestConfiguration();
    strict_1.default.equal(policy.thirdParty, false);
    strict_1.default.ok(Object.entries(policy)
        .filter(([key]) => key !== "thirdParty")
        .every(([, enabled]) => enabled));
    strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, "https://example.com/image.png"), false);
    for (const path of [
        "avatar-decoration-presets/a_0123456789.png",
        "assets/collectibles/nameplates/video.webm",
        "assets/profile_effects/effect.png",
        "media/v1/collectibles-shop/123/static",
        "stickers/123.png",
        "bad-domains/hashes.json",
        "assets/content/image.png",
        "app-icons/123/hash.png",
        "soundboard-sounds/123",
    ])
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, `https://cdn.discordapp.com/${path}`), true, path);
});
(0, node_test_1.test)("turning the fallback off blocks non decoration assets", () => {
    const policy = new ExternalRequestConfiguration_1.ExternalRequestConfiguration();
    policy.discordAssetFallback = false;
    policy.discordStickerPacks = false;
    for (const path of ["stickers/123.png", "bad-domains/hashes.json", "assets/content/image.png", "app-icons/123/hash.png", "soundboard-sounds/123"])
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, `https://cdn.discordapp.com/${path}`), false, path);
    strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, "https://cdn.discordapp.com/avatar-decoration-presets/a_0123456789.png"), true);
});
(0, node_test_1.test)("decoration exception cannot bypass origin, transport or path restrictions", () => {
    const policy = Object.assign(new ExternalRequestConfiguration_1.ExternalRequestConfiguration(), {
        discordAssetFallback: false,
        discordClientAssets: false,
        discordGames: false,
        discordTemplates: false,
        discordStickerPacks: false,
        discordBadDomains: false,
        thirdParty: false,
    });
    for (const url of [
        "https://example.com/avatar-decoration-presets/image.png",
        "https://cdn.discordapp.com.example.com/avatar-decoration-presets/image.png",
        "http://cdn.discordapp.com/avatar-decoration-presets/image.png",
        "https://user@cdn.discordapp.com/avatar-decoration-presets/image.png",
        "https://cdn.discordapp.com:8443/avatar-decoration-presets/image.png",
        "https://cdn.discordapp.com/avatar-decoration-presets/../stickers/123.png",
        "https://cdn.discordapp.com/avatar-decoration-presets/image%2fextra.png",
        "https://cdn.discordapp.com/avatar-decoration-presets/",
        "not a URL",
    ])
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, url), false, url);
    policy.discordDecorations = false;
    policy.discordAssetFallback = true;
    policy.discordStickerPacks = true;
    strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, "https://cdn.discordapp.com/avatar-decoration-presets/image.png"), false);
    strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, "https://cdn.discordapp.com/stickers/123.png"), true);
    strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, "https://example.com/stickers/123.png"), false);
});
//# sourceMappingURL=ExternalRequestConfiguration.test.js.map