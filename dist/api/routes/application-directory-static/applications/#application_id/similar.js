"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (_req, res) => {
    res.json({ applications: [], num_pages: 0, load_id: (0, node_crypto_1.randomUUID)() });
});
exports.default = router;
//# sourceMappingURL=similar.js.map