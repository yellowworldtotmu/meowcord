"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ responses: { 204: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    util_1.PhoneVerification.send(util_1.PhoneVerification.normalize(req.body?.phone), req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=resend.js.map