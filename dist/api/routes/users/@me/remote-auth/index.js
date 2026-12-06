"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emitRemoteAuth = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const emitRemoteAuth = (fingerprint, event, data = {}) => (0, util_2.emitEvent)({ session_id: `remote-auth:${fingerprint}`, event: event, data });
exports.emitRemoteAuth = emitRemoteAuth;
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: false }), async (req, res) => {
    const { fingerprint } = req.body;
    if (typeof fingerprint !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(fingerprint))
        throw new util_1.ResponseError(400, { message: "Invalid remote auth fingerprint", code: 10061 });
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, discriminator: true, avatar: true },
    });
    await (0, exports.emitRemoteAuth)(fingerprint, "REMOTE_AUTH_PENDING_TICKET", {
        user: `${user.id}:${user.discriminator}:${user.avatar ?? "0"}:${user.username}`,
    });
    res.json({
        handshake_token: (0, util_1.signTicket)({ typ: "ra_handshake", uid: user.id, fp: fingerprint }, 300),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map