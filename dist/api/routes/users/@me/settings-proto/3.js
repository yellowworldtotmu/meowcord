"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "SettingsProtoResponse",
        },
    },
    spacebarOnly: false,
}), (req, res) => {
    res.json({ settings: "" });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "SettingsProtoUpdateSchema",
    responses: {
        200: {
            body: "SettingsProtoUpdateResponse",
        },
    },
    spacebarOnly: false,
}), (req, res) => {
    res.json({ settings: "", out_of_date: false });
});
exports.default = router;
//# sourceMappingURL=3.js.map