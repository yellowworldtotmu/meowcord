"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "APILimitsConfiguration",
        },
    },
    spacebarOnly: true,
    authentication: "optional",
}), (req, res) => {
    const { limits } = util_1.Config.get();
    // TODO: handle rights
    res.json(limits);
});
exports.default = router;
//# sourceMappingURL=limits.js.map