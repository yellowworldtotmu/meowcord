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
            body: "SpacebarWellKnownClientResponse",
        },
    },
}), (req, res) => {
    res.json({
        api: {
            baseUrl: util_1.Config.get().api.endpointPublic.split("/api/")[0],
            apiVersions: {
                default: util_1.Config.get().api.defaultVersion,
                active: util_1.Config.get().api.activeVersions,
            },
        },
        cdn: {
            baseUrl: util_1.Config.get().cdn.endpointPublic,
        },
        gateway: {
            baseUrl: util_1.Config.get().gateway.endpointPublic,
            encoding: ["etf", "json"],
            compression: ["zstd-stream", "zlib-stream", null],
        },
        admin: util_1.Config.get().admin.endpointPublic === null
            ? undefined
            : {
                baseUrl: util_1.Config.get().admin.endpointPublic,
            },
    });
});
exports.default = router;
//# sourceMappingURL=client.js.map