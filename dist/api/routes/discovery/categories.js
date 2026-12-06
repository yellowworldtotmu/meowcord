"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        primary_only: {
            type: "boolean",
            default: false,
            required: false,
        },
        locale: {
            type: "string",
            default: "en_US",
            required: false,
        },
    },
    responses: {
        200: {
            body: "APIDiscoveryCategoryArray",
        },
    },
}), async (req, res) => {
    const { locale, primary_only } = req.query;
    const out = primary_only ? await database_1.Categories.find({ where: { is_primary: true } }) : await database_1.Categories.find();
    res.send(out.map((x) => x.toDiscoveryCategory(locale)));
});
exports.default = router;
//# sourceMappingURL=categories.js.map