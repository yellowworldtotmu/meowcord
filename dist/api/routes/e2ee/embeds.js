"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const EmbedHandlers_1 = require("../../util/utility/EmbedHandlers");
const router = (0, express_1.Router)({ mergeParams: true });
// Link previews for encrypted chats: the client sends only the links it found after decrypting, never the message
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_embeds", 30, 60), (0, middlewares_1.route)({ spacebarOnly: true }), async (req, res) => {
    const raw = req.body?.urls;
    const urls = [...new Set(Array.isArray(raw) ? raw.filter((u) => typeof u === "string" && /^https?:\/\//i.test(u) && u.length < 2048) : [])].slice(0, 5);
    const embeds = {};
    if (urls.length)
        await (0, EmbedHandlers_1.getOrUpdateEmbedCache)(urls, async (url, found) => void (embeds[url] = found));
    res.json({ embeds });
});
exports.default = router;
//# sourceMappingURL=embeds.js.map