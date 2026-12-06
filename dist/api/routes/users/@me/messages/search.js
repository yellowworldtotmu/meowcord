"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/tabs", (0, middlewares_1.route)({
    responses: {
        200: {},
    },
}), async (req, res) => {
    const ids = req.body.channel_ids === undefined ? [] : (Array.isArray(req.body.channel_ids) ? req.body.channel_ids : [req.body.channel_ids]).map(String);
    const channels = await (0, util_1.getSearchableChannels)(req.user_id, undefined, ids);
    res.json(await (0, util_1.searchTabs)(req.user_id, channels, { include_nsfw: true, ...req.body }));
});
exports.default = router;
//# sourceMappingURL=search.js.map