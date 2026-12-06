"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    (0, inputCaps_1.assertMaxLength)("query", req.query.query, 100);
    const pageSize = Math.min(Math.max(Number(req.query.page_size) || 20, 1), 50);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const { applications, total } = await (0, Application_1.listDirectoryApplications)(String(req.query.query ?? ""), (page - 1) * pageSize, pageSize);
    res.json({
        results: applications.map((data) => ({ type: 1, data })),
        counts_by_category: {},
        result_count: total,
        num_pages: Math.ceil(total / pageSize),
        type: 1,
        load_id: (0, node_crypto_1.randomUUID)(),
    });
});
exports.default = router;
//# sourceMappingURL=search.js.map