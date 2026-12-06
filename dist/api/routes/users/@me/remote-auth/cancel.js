"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const index_1 = require("./index");
const finish_1 = require("./finish");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: false }), async (req, res) => {
    await (0, index_1.emitRemoteAuth)((0, finish_1.readHandshake)(req), "REMOTE_AUTH_CANCEL");
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=cancel.js.map