"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const searchable = async (userId, channelId) => {
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channelId } });
    (await (0, util_2.getPermission)(userId, channel.guild_id ?? undefined, channelId)).hasThrow("VIEW_CHANNEL");
    return (0, util_1.getSearchableChannels)(userId, channel.guild_id ?? undefined, [channelId]);
};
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
    const { channel_id } = req.params;
    const channels = await searchable(req.user_id, channel_id);
    res.json((0, util_1.searchResponse)(req.user_id, await (0, util_1.searchMessages)(req.user_id, channels, { include_nsfw: true, ...req.query })));
});
router.post("/tabs", (0, middlewares_1.route)({
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channels = await searchable(req.user_id, channel_id);
    res.json(await (0, util_1.searchTabs)(req.user_id, channels, { include_nsfw: true, ...req.body }));
});
exports.default = router;
//# sourceMappingURL=search.js.map