"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const all_json_1 = tslib_1.__importDefault(require("email-providers/all.json"));
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "EmailDomainLookupSchema",
    responses: {
        200: {
            body: "EmailDomainLookupResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), (req, res) => {
    const { email } = req.body;
    const [_, tld] = email.split("@");
    if (all_json_1.default.includes(tld.toLowerCase())) {
        throw (0, util_1.FieldErrors)({
            name: {
                message: "That looks like a personal email address. Please use your official student email.",
                code: "EMAIL_IS_UNOFFICIAL",
            },
        });
    }
    return res.json({
        guilds_info: [],
        has_matching_guild: false,
    });
});
// noinspection JSUnusedLocalSymbols - TODO: implement
router.post("/verify-code", (0, middlewares_1.route)({
    requestBody: "EmailDomainLookupVerifyCodeSchema",
    responses: {
        // 200: {
        // 	body: "EmailDomainLookupVerifyCodeResponse",
        // },
        400: {
            body: "APIErrorResponse",
        },
        501: {},
    },
}), (req, res) => {
    const { email } = req.body;
    const [_, tld] = email.split("@");
    if (all_json_1.default.includes(tld.toLowerCase())) {
        throw (0, util_1.FieldErrors)({
            name: {
                message: "That looks like a personal email address. Please use your official student email.",
                code: "EMAIL_IS_UNOFFICIAL",
            },
        });
    }
    throw new HTTPError_1.HTTPError("Not implemented", 501);
    // return res.json({
    // 	guild: null,
    // 	joined: false,
    // } as EmailDomainLookupVerifyCodeResponse);
});
exports.default = router;
//# sourceMappingURL=email-domain-lookup.js.map