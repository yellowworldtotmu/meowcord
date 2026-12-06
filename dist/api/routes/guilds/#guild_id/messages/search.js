"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const channelIdsOf = (value) => (value === undefined ? [] : (Array.isArray(value) ? value : [value]).map(String));
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GuildMessagesSearchResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        422: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    (await (0, util_2.getPermission)(req.user_id, guild_id)).hasThrow("VIEW_CHANNEL");
    const channels = await (0, util_1.getSearchableChannels)(req.user_id, guild_id, channelIdsOf(req.query.channel_id));
    res.json((0, util_1.searchResponse)(req.user_id, await (0, util_1.searchMessages)(req.user_id, channels, req.query)));
});
router.post("/tabs", (0, middlewares_1.route)({
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    (await (0, util_2.getPermission)(req.user_id, guild_id)).hasThrow("VIEW_CHANNEL");
    const channels = await (0, util_1.getSearchableChannels)(req.user_id, guild_id, channelIdsOf(req.body.channel_ids));
    res.json(await (0, util_1.searchTabs)(req.user_id, channels, req.body));
});
exports.default = router;
//# sourceMappingURL=search.js.map