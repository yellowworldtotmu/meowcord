"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const UserPreferenceSettings_1 = require("@spacebar/api/util/handlers/UserPreferenceSettings");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "UserSettings",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const [settings, protos] = await Promise.all([database_1.UserSettings.getOrDefault(req.user_id), database_1.UserSettingsProtos.getOrDefault(req.user_id)]);
    return res.json(settings.toLegacy(protos.userSettings));
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "UserSettingsUpdateSchema",
    responses: {
        200: {
            body: "UserSettings",
        },
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    if (!req.body)
        return res.status(400).json({ code: 400, message: "Invalid request body" });
    res.json(await (0, UserPreferenceSettings_1.updateUserPreferenceSettings)(req.user_id, req.body));
});
exports.default = router;
//# sourceMappingURL=settings.js.map