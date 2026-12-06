"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    deprecated: true,
    responses: {
        200: {
            body: "SpacebarWellKnownLegacyResponse",
        },
    },
}), (req, res) => {
    res.json({
        api: (util_1.Config.get().api.endpointPublic + "/api/").replace("//api/", "/api/"),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map