"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 204: {} } }), async (req, res) => {
    const harvest = await (0, util_1.getHarvest)(req.user_id);
    if (!harvest)
        return res.sendStatus(204);
    res.json(harvest);
});
router.post("/", (0, middlewares_1.route)({ responses: { 200: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    const harvest = await (0, util_1.createHarvest)(req.user_id, req.body?.backends);
    if (!harvest)
        throw new util_1.ResponseError(400, {
            message: "You already have a pending data package request.",
            code: 0,
        });
    res.json(harvest);
});
exports.default = router;
//# sourceMappingURL=harvest.js.map