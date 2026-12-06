"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ responses: { 204: {}, 404: {} } }), async (req, res) => {
    await (0, index_1.assertRecipient)(req);
    const recipients = (0, index_1.ringRecipients)(req) ?? [req.user_id];
    await database_1.PrivateCalls.stopRinging(req.params.channel_id, recipients);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=stop-ringing.js.map