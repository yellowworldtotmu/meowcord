"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    responses: {
        200: {
            body: "SpacebarVersionResponse",
        },
    },
}), (req, res) => {
    res.json({
        implementation: "spacebar-server-ts",
        version: (0, util_1.getRevInfoOrFail)(),
    });
});
exports.default = router;
//# sourceMappingURL=version.js.map