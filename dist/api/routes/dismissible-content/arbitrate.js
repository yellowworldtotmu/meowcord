"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), (req, res) => {
    const candidates = Array.isArray(req.body?.candidates) ? req.body.candidates.slice(0, 100) : [];
    const contents = [
        ...new Set(candidates.flatMap((candidate) => {
            const content = candidate?.content;
            return (typeof content === "string" && content.length <= 128) || (typeof content === "number" && Number.isFinite(content)) ? [content] : [];
        })),
    ];
    res.json({ candidates: contents.map((content) => ({ content })) });
});
exports.default = router;
//# sourceMappingURL=arbitrate.js.map