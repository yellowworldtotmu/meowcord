"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    authentication: "optional",
    responses: {
        200: {
            body: "APIConnectionsConfiguration",
        },
    },
}), (req, res) => {
    const config = util_1.ConnectionConfig.get();
    res.json({
        ...Object.fromEntries(Object.entries(config).map(([key, value]) => [key, { enabled: !!value?.enabled }])),
        domain: { enabled: true },
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map