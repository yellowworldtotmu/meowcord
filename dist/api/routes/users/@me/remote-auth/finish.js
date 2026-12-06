"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readHandshake = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const index_1 = require("./index");
const readHandshake = (req) => {
    const decoded = (0, util_1.readTicket)(req.body?.handshake_token, "ra_handshake");
    if (!decoded?.fp || decoded.uid !== req.user_id)
        throw new util_1.ResponseError(400, { message: "Invalid remote auth handshake token", code: 10061 });
    return decoded.fp;
};
exports.readHandshake = readHandshake;
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: false }), async (req, res) => {
    await (0, index_1.emitRemoteAuth)((0, exports.readHandshake)(req), "REMOTE_AUTH_PENDING_LOGIN", { user_id: req.user_id });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=finish.js.map