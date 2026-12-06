"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DetectableGames = exports.customGameToDetectable = exports.serializeCustomGame = exports.cleanGameAliases = void 0;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const util_1 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const SOURCE = "https://discord.com/api/v10/games/detectable";
const CACHE_FILE = node_path_1.default.join(util_1.ASSETS_FOLDER, "detectable.json");
const TTL = 6 * 3_600_000;
const SUGGESTED = ["Minecraft", "Fortnite", "League of Legends", "VALORANT", "Roblox", "Counter-Strike 2", "Genshin Impact", "Overwatch 2", "Apex Legends", "Grand Theft Auto V"];
let loaded;
let pending;
// games the admins added, kept until one of them changes; listed before discord's
let custom;
let pendingCustom;
let customRevision = 0;
let merged;
const index = (games, expires) => ({
    games,
    byId: new Map(games.map((x) => [x.id, x])),
    expires,
});
const cleanGameAliases = (aliases) => [...new Set((aliases ?? []).map((alias) => alias.trim()).filter(Boolean))];
exports.cleanGameAliases = cleanGameAliases;
const serializeCustomGame = (game) => ({
    id: game.id,
    name: game.name,
    aliases: game.aliases ?? [],
    icon_hash: game.icon_hash ?? null,
    cover_image_hash: game.cover_image_hash ?? null,
    created_at: game.created_at,
});
exports.serializeCustomGame = serializeCustomGame;
const customGameToDetectable = (game) => ({
    id: game.id,
    name: game.name,
    aliases: game.aliases ?? [],
    executables: [],
    icon_hash: game.icon_hash ?? null,
    cover_image_hash: game.cover_image_hash ?? null,
    themes: [],
    third_party_skus: [],
    overlay: false,
    hook: false,
});
exports.customGameToDetectable = customGameToDetectable;
async function fetchList() {
    if (!util_1.Config.get().externalRequests.discordGames)
        return undefined;
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(20000), redirect: "error" }).catch(() => undefined);
    if (!res?.ok)
        return undefined;
    const text = await res.text();
    const games = JSON.parse(text);
    if (!Array.isArray(games) || games.some((game) => typeof game.id !== "string" || typeof game.name !== "string"))
        return undefined;
    await promises_1.default.writeFile(CACHE_FILE, text).catch(() => undefined);
    return games;
}
exports.DetectableGames = {
    async load() {
        const remote = await this.loadRemote();
        if (!custom) {
            const revision = customRevision;
            const task = (pendingCustom ??= database_1.CustomGame.find({ order: { name: "ASC" } }).then((games) => games.map(exports.customGameToDetectable)));
            let games;
            try {
                games = await task;
            }
            finally {
                if (pendingCustom === task)
                    pendingCustom = undefined;
            }
            if (revision !== customRevision)
                return this.load();
            custom ??= games;
        }
        if (merged?.remote !== remote || merged.custom !== custom)
            merged = { remote, custom, index: index([...custom, ...remote.games], remote.expires) };
        return merged.index;
    },
    /** Call after adding, changing or removing a custom game. */
    invalidateCustom() {
        custom = undefined;
        pendingCustom = undefined;
        customRevision++;
    },
    async loadRemote() {
        if (loaded && loaded.expires > Date.now())
            return loaded;
        pending ??= (async () => {
            const stat = await promises_1.default.stat(CACHE_FILE).catch(() => undefined);
            const fresh = stat && Date.now() - stat.mtimeMs < TTL;
            const local = stat
                ? await promises_1.default
                    .readFile(CACHE_FILE, "utf8")
                    .then((text) => JSON.parse(text))
                    .catch(() => [])
                : [];
            const games = Array.isArray(local) && local.length && local.every((game) => game && typeof game.id === "string" && typeof game.name === "string")
                ? local
                : ((await fetchList().catch(() => undefined)) ?? []);
            if (!fresh && games === local && util_1.Config.get().externalRequests.discordGames) {
                void fetchList()
                    .then((updated) => {
                    if (updated)
                        loaded = index(updated, Date.now() + TTL);
                })
                    .catch(() => undefined);
            }
            loaded = index(games, Date.now() + (games.length ? TTL : 60_000));
            return loaded;
        })().finally(() => (pending = undefined));
        return pending;
    },
    async search(query, limit = 10) {
        const q = query.trim().toLowerCase();
        if (!q)
            return [];
        const { games } = await this.load();
        const scored = [];
        for (const game of games) {
            const names = [game.name, ...(game.aliases ?? [])].map((x) => x.toLowerCase());
            const score = names.some((x) => x === q) ? 0 : names.some((x) => x.startsWith(q)) ? 1 : names.some((x) => x.includes(q)) ? 2 : -1;
            if (score >= 0)
                scored.push({ game, score });
        }
        return scored
            .sort((a, b) => a.score - b.score || a.game.name.length - b.game.name.length)
            .slice(0, limit)
            .map((x) => x.game);
    },
    async suggested() {
        const { games } = await this.load();
        return SUGGESTED.map((name) => games.find((x) => x.name === name)?.id).filter((x) => !!x);
    },
    toGame(game) {
        return {
            id: game.id,
            name: game.name,
            description: "",
            aliases: game.aliases ?? [],
            executables: game.executables ?? [],
            overlay: game.overlay ?? false,
            overlay_warn: game.overlay_warn ?? false,
            overlay_compatibility_hook: game.overlay_compatibility_hook ?? false,
            overlay_methods: game.overlay_methods ?? 0,
            hook: game.hook ?? true,
            third_party_skus: game.third_party_skus ?? [],
            themes: game.themes ?? [],
            genres: [],
            platforms: [],
            platform_availability: [],
            websites: [],
            companies: [],
            media: {
                icon: game.icon_hash ? { type: "hash", value: game.icon_hash } : undefined,
                cover: game.cover_image_hash ? { type: "hash", value: game.cover_image_hash } : undefined,
            },
            game_flags: 0,
            content_classification: game.content_classification,
        };
    },
};
//# sourceMappingURL=games.js.map