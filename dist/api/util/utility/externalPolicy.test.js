"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const util_1 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const games_1 = require("./games");
const detectableGames_1 = require("./detectableGames");
const StickerPacks_1 = require("./StickerPacks");
const guildTemplates_1 = require("./guildTemplates");
const Storage_1 = require("../../../cdn/util/Storage");
const upstream_1 = require("../../../cdn/util/upstream");
const EmbedHandlers_1 = require("./EmbedHandlers");
(0, node_test_1.afterEach)(() => node_test_1.mock.restoreAll());
(0, node_test_1.test)("offline policy returns stale local games and rejects optional upstream without fetching", async () => {
    const config = new util_1.ConfigValue();
    for (const key of Object.keys(config.externalRequests))
        config.externalRequests[key] = false;
    config.templates.enabled = true;
    config.templates.allowDiscordTemplates = true;
    node_test_1.mock.method(util_1.Config, "get", () => config);
    const network = node_test_1.mock.method(globalThis, "fetch", async () => {
        throw new Error("unexpected outbound request");
    });
    node_test_1.mock.method(promises_1.default, "stat", async () => ({ mtimeMs: 0 }));
    node_test_1.mock.method(promises_1.default, "readFile", async () => JSON.stringify([{ id: "local-game", name: "Offline game" }]));
    const customReads = node_test_1.mock.method(database_1.CustomGame, "find", async () => []);
    node_test_1.mock.method(database_1.Template, "findOne", async () => null);
    const cachedArt = Buffer.from("previously cached art");
    node_test_1.mock.method(Storage_1.storage, "get", async (path) => (path === "cached-decoration" ? cachedArt : null));
    const games = await Promise.all(Array.from({ length: 20 }, () => (0, detectableGames_1.getDetectableGames)()));
    strict_1.default.deepEqual(games[0].map((game) => game.id), ["local-game"]);
    strict_1.default.ok(games.every((list) => list === games[0]), "concurrent lookups share an index");
    strict_1.default.equal(customReads.mock.callCount(), 1, "coalesce custom game database queries");
    strict_1.default.deepEqual((await (0, detectableGames_1.getDetectableGamesById)(["missing", "local-game"])).map((game) => game.id), ["local-game"]);
    strict_1.default.equal((await games_1.DetectableGames.search("Offline"))[0].id, "local-game");
    await (0, StickerPacks_1.ensureStandardStickerPacks)();
    await strict_1.default.rejects((0, guildTemplates_1.resolveGuildTemplate)("discord:missing"));
    strict_1.default.equal(await (0, upstream_1.fetchUpstreamAsset)("stickers/123", "https://cdn.discordapp.com/stickers/123.png"), null);
    strict_1.default.equal(await (0, upstream_1.fetchUpstreamAsset)("untrusted", "https://example.com/avatar-decoration-presets/image.png"), null);
    config.externalRequests.discordDecorations = false;
    strict_1.default.equal(await (0, upstream_1.fetchUpstreamAsset)("cached-decoration", "https://cdn.discordapp.com/avatar-decoration-presets/image.png"), cachedArt);
    strict_1.default.equal(network.mock.callCount(), 0);
});
(0, node_test_1.test)("decoration cache misses share one request and missing art is briefly cached", async () => {
    node_test_1.mock.method(util_1.Config, "get", () => new util_1.ConfigValue());
    const bodies = new Map();
    node_test_1.mock.method(Storage_1.storage, "get", async (path) => bodies.get(path) ?? null);
    node_test_1.mock.method(Storage_1.storage, "set", async (path, body) => {
        bodies.set(path, body);
    });
    const network = node_test_1.mock.method(globalThis, "fetch", async (url, options) => {
        strict_1.default.equal(options?.redirect, "error", "decoration requests cannot redirect off the allowed host");
        return new Response(String(url).includes("missing") ? null : "art", {
            status: String(url).includes("missing") ? 404 : 200,
        });
    });
    const url = "https://cdn.discordapp.com/avatar-decoration-presets/existing.png";
    const art = await Promise.all(Array.from({ length: 20 }, () => (0, upstream_1.fetchUpstreamAsset)("test-art", url)));
    strict_1.default.ok(art.every((body) => body?.toString() === "art"));
    strict_1.default.equal(network.mock.callCount(), 1);
    strict_1.default.equal((await (0, upstream_1.fetchUpstreamAsset)("test-art", url))?.toString(), "art");
    strict_1.default.equal(network.mock.callCount(), 1, "the next request uses persisted bytes");
    const missingUrl = "https://cdn.discordapp.com/avatar-decoration-presets/missing.png";
    strict_1.default.equal(await (0, upstream_1.fetchUpstreamAsset)("test-missing-art", missingUrl), null);
    strict_1.default.equal(await (0, upstream_1.fetchUpstreamAsset)("test-missing-art", missingUrl), null);
    strict_1.default.equal(network.mock.callCount(), 2, "a missing asset is not fetched on every request");
});
(0, node_test_1.test)("a configured Twitter key does not bypass the external provider policy", async () => {
    const config = new util_1.ConfigValue();
    config.external.twitter = "inert-test-key";
    node_test_1.mock.method(util_1.Config, "get", () => config);
    const network = node_test_1.mock.method(globalThis, "fetch", async () => {
        throw new Error("unexpected outbound request");
    });
    strict_1.default.equal(await EmbedHandlers_1.EmbedHandlers["www.twitter.com"](new URL("https://www.twitter.com/test/status/123")), null);
    strict_1.default.equal(network.mock.callCount(), 0);
});
//# sourceMappingURL=externalPolicy.test.js.map