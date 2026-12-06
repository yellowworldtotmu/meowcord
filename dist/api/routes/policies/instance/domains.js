"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "InstanceDomainsResponse",
        },
    },
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    const { cdn, gateway, api } = util_1.Config.get();
    res.json({
        admin: util_1.Config.get().admin.endpointPublic,
        api: (util_1.Config.get().api.endpointPublic + "/api/").replace("//api/", "/api/"), // Transitional, see /.well-known/spacebar/client
        apiEndpoint: api.endpointPublic,
        cdn: cdn.endpointPublic,
        defaultApiVersion: api.defaultVersion,
        gateway: gateway.endpointPublic,
    });
});
exports.default = router;
//# sourceMappingURL=domains.js.map