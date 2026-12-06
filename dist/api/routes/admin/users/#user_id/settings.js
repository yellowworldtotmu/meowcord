"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const AdminUserCustomization_1 = require("@spacebar/api/util/handlers/AdminUserCustomization");
const database_1 = require("@spacebar/database");
const UserPreferenceSettings_1 = require("@spacebar/api/util/handlers/UserPreferenceSettings");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "VIEW_USERS", spacebarOnly: true }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req);
    if (target.bot)
        throw new HTTPError_1.HTTPError("Bot accounts do not have client preferences", 400);
    const [settings, proto] = await Promise.all([database_1.UserSettings.getOrDefault(target.id), database_1.UserSettingsProtos.getOrDefault(target.id)]);
    res.json(settings.toLegacy(proto.userSettings));
});
router.patch("/", (0, middlewares_1.route)({ right: "MANAGE_USERS", spacebarOnly: true, requestBody: "UserSettingsUpdateSchema" }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req, "client preferences");
    if (target.bot)
        throw new HTTPError_1.HTTPError("Bot accounts do not have client preferences", 400);
    const fields = Object.keys(req.body);
    res.json(await (0, UserPreferenceSettings_1.updateUserPreferenceSettings)(target.id, req.body, (manager) => (0, AdminUserCustomization_1.recordAdminCustomization)(req, target.id, "client_preferences", fields, manager)));
});
exports.default = router;
//# sourceMappingURL=settings.js.map