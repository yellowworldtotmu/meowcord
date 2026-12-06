"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), (req, res) => {
    console.log(`/stop was called by ${req.user_id} at ${new Date()}`);
    res.sendStatus(200);
    ProcessLifecycle_1.ProcessLifecycle.Shutdown().catch((e) => {
        console.error("Failed to shut down:", e);
    });
});
exports.default = router;
//# sourceMappingURL=stop.js.map