"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
async function status() {
    const database = (0, database_1.getDatabase)();
    const [usage] = (await database
        ?.query("SELECT CAST(COALESCE(SUM(bytes),0) AS text) AS bytes,CAST(COUNT(*) AS text) AS objects FROM storage_runtime_objects WHERE category='cache'")
        .catch(() => undefined)) ?? [undefined];
    const [evictions] = (await database
        ?.query("SELECT CAST(COALESCE(SUM(objects),0) AS text) AS objects,CAST(COALESCE(SUM(bytes),0) AS text) AS bytes,CAST(MAX(last_evicted_at) AS text) AS last_evicted_at FROM storage_cache_evictions")
        .catch(() => undefined)) ?? [undefined];
    const { cacheBytes, cacheObjects } = util_1.Config.get().cdn.storageQuota;
    return {
        ...(await util_1.Collectibles.status()),
        cache: usage && {
            bytes: Number(usage.bytes),
            objects: Number(usage.objects),
            limit_bytes: cacheBytes,
            limit_objects: cacheObjects,
            evicted_objects: Number(evictions?.objects ?? 0),
            evicted_bytes: Number(evictions?.bytes ?? 0),
            last_evicted_at: evictions?.last_evicted_at ? new Date(Number(evictions.last_evicted_at)).toISOString() : null,
        },
    };
}
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Where the Shop catalogue comes from, when it was last refreshed and how full the upstream art cache is",
}), async (req, res) => {
    res.json(await status());
});
router.post("/refresh", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Download the collectibles catalogue and profile effects again and reload the Shop",
}), async (req, res) => {
    await util_1.Collectibles.refresh();
    console.log(`[Admin] User ${req.user_id} refreshed the collectibles catalogue`);
    res.json(await status());
});
exports.default = router;
//# sourceMappingURL=collectibles.js.map