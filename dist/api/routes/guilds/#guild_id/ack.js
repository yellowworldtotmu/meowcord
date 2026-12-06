"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/:read_state_type/:entity_id", (0, middlewares_1.route)({ responses: { 204: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    await database_1.Member.IsInGuildOrFail(req.user_id, req.params.guild_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=ack.js.map