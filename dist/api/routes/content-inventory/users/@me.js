"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), (req, res) => {
    res.json({
        request_id: null,
        entries: [],
        unranked_game_entries: [],
        expired_at: null,
        refresh_stale_inbox_after_ms: null,
        wait_ms_until_next_fetch: 30 * 60 * 1000,
    });
});
exports.default = router;
//# sourceMappingURL=@me.js.map