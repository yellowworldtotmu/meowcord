"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const threads_1 = require("../../../../threads");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), (0, threads_1.listArchivedThreads)("joined"));
exports.default = router;
//# sourceMappingURL=private.js.map