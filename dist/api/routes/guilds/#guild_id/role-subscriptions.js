"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/settings", (0, middlewares_1.route)({ permission: [], responses: { 200: {} } }), (req, res) => {
    res.json({ guild_id: req.params.guild_id, description: "", benefits: [], cover_image_asset: null, is_monetization_enabled: false, full_server_gate: false });
});
router.get("/group-listings", (0, middlewares_1.route)({ permission: [], responses: { 200: {} } }), (req, res) => {
    res.json([]);
});
router.get("/trials", (0, middlewares_1.route)({ permission: [], responses: { 200: {} } }), (req, res) => {
    res.json([]);
});
exports.default = router;
//# sourceMappingURL=role-subscriptions.js.map