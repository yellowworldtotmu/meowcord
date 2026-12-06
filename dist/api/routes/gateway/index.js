"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GatewayResponse",
        },
    },
    authentication: "never",
}), (req, res) => {
    const { endpointPublic } = util_1.Config.get().gateway;
    res.json({
        url: endpointPublic,
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map