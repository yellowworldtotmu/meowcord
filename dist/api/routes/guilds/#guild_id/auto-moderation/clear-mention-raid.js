"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        204: {},
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    await (0, util_1.clearMentionRaid)(req.params.guild_id, req.user_id);
    return res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=clear-mention-raid.js.map