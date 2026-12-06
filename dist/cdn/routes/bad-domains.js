"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const util_2 = require("../util");
const router = (0, express_1.Router)({ mergeParams: true });
const FILES = {
    "current_revision.txt": { type: "text/plain", fallback: "0" },
    "updated_hashes.json": { type: "application/json", fallback: "[]" },
    "hashes.json": { type: "application/json", fallback: "[]" },
};
const TTL = 3_600_000;
const cache = new Map();
router.get("/:file", async (req, res) => {
    const file = req.params.file;
    const known = FILES[file];
    if (!known)
        return (0, util_2.setCacheControlNotFound)(req, res);
    let entry = cache.get(file);
    if (util_1.Config.get().externalRequests.discordBadDomains && (!entry || entry.expires < Date.now())) {
        const upstream = await fetch(`https://cdn.discordapp.com/bad-domains/${file}`, {
            signal: AbortSignal.timeout(10000),
            redirect: "error",
        }).catch(() => undefined);
        if (upstream?.ok)
            cache.set(file, (entry = { body: Buffer.from(await upstream.arrayBuffer()), expires: Date.now() + TTL }));
    }
    res.set("Content-Type", known.type);
    res.set("Cache-Control", "public, max-age=3600");
    return res.send(entry?.body ?? known.fallback);
});
exports.default = router;
//# sourceMappingURL=bad-domains.js.map