"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/@me", (0, middlewares_1.route)({}), (req, res) => {
    res.json({
        quests: [],
        excluded_quests: [],
        quest_enrollment_blocked_until: null,
        quest_access_suspended_until: null,
    });
});
router.get("/@me/claimed", (0, middlewares_1.route)({}), (req, res) => {
    res.json({ quests: [] });
});
router.get("/decision", (0, middlewares_1.route)({}), (req, res) => {
    res.json({
        request_id: null,
        quest: null,
        creative: null,
        ad_identifiers: null,
        ad_context: null,
        response_ttl_seconds: 86400,
    });
});
router.get("/get-decisions", (0, middlewares_1.route)({}), (req, res) => {
    res.json({ request_id: null, decisions: [] });
});
exports.default = router;
//# sourceMappingURL=quests.js.map