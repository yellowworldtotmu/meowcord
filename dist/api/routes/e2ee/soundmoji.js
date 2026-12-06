"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const Soundboard_1 = require("../../util/utility/Soundboard");
const router = (0, express_1.Router)({ mergeParams: true });
// Soundmojis for encrypted chats: the server can't see the message, so the client sends only the sound ids it found
// after decrypting ("guild_id:sound_id", 0 for the default sounds) and gets back what it would have attached itself
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_soundmoji", 60, 60), (0, middlewares_1.route)({ spacebarOnly: true }), async (req, res) => {
    const raw = req.body?.refs;
    const refs = [...new Set(Array.isArray(raw) ? raw.filter((r) => typeof r === "string" && /^\d{1,20}:\d{1,20}$/.test(r)) : [])].slice(0, 25);
    const sounds = refs.length ? await (0, Soundboard_1.resolveSoundmoji)(refs.map((ref) => `<sound:${ref}>`).join(" ")) : null;
    res.json({ sounds: sounds ?? [] });
});
exports.default = router;
//# sourceMappingURL=soundmoji.js.map