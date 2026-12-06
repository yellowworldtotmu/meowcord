"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json([]);
});
router.put("/", (0, middlewares_1.route)({ permission: "MANAGE_ROLES" }), async (req, res) => {
    res.json(Array.isArray(req.body) ? req.body : []);
});
exports.default = router;
//# sourceMappingURL=configuration.js.map