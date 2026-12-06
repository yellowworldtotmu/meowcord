"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "RefreshUrlsRequestSchema",
    responses: {
        200: {
            body: "RefreshUrlsResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), (req, res) => {
    const { attachment_urls } = req.body;
    const refreshed_urls = attachment_urls.map((url) => (0, util_1.getUrlSignature)(new util_1.NewUrlSignatureData({
        url: url,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    }))
        .applyToUrl(url)
        .toString());
    return res.status(200).json({
        refreshed_urls,
    });
});
exports.default = router;
//# sourceMappingURL=refresh-urls.js.map