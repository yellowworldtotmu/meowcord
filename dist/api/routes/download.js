"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        302: {},
        404: {
            body: "APIErrorResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const { platform } = req.query;
    (0, inputCaps_1.assertMaxLength)("platform", platform, 32);
    if (!platform)
        throw (0, util_1.FieldErrors)({
            platform: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    const release = await database_1.ClientRelease.findOneOrFail({
        where: {
            enabled: true,
            platform: platform,
        },
        order: { pub_date: "DESC" },
    });
    res.redirect(release.url);
});
exports.default = router;
//# sourceMappingURL=download.js.map