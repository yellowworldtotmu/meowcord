"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json((await (0, util_1.listFriendInvites)(req.user_id)).map((invite) => invite.toMetadataJSON()));
});
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    if (req.user_bot)
        throw util_2.DiscordApiErrors.BOT_PROHIBITED_ENDPOINT;
    res.json((await (0, util_1.createFriendInvite)(req.user_id)).toMetadataJSON());
});
router.delete("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json((await (0, util_1.revokeFriendInvites)(req.user_id)).map((invite) => invite.toMetadataJSON()));
});
exports.default = router;
//# sourceMappingURL=invites.js.map