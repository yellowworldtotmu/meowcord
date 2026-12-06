"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "LocationMetadataResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    //TODO
    //Note: It's most likely related to legal. At the moment Discord hasn't finished this too
    const country_code = (await util_1.IpDataClient.getIpInfo(req.ip))?.country_code;
    res.json({
        consent_required: false,
        country_code: country_code ?? "US",
        promotional_email_opt_in: { required: false, pre_checked: false },
    });
});
exports.default = router;
//# sourceMappingURL=location-metadata.js.map