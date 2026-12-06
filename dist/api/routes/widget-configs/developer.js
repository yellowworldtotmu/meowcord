"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const apps = await (0, ApplicationWidgets_1.findWidgetApplications)({ owner_id: req.user_id });
    res.json({
        applications: apps.map(Application_1.toPublicApplication),
        configs: Object.fromEntries(apps.map((app) => [app.id, [(0, ApplicationWidgets_1.toClientWidgetConfig)(app, req.user_id)]])),
    });
});
exports.default = router;
//# sourceMappingURL=developer.js.map