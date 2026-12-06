"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const router = (0, express_1.Router)({ mergeParams: true });
// The widgets offered in the client's Add Widget picker: your own, the ones apps have data for you in, and public ones.
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const linked = (await database_1.ApplicationIdentity.find({
        where: { user_id: req.user_id },
        select: { application_id: true },
    })).map((x) => x.application_id);
    const apps = await (0, ApplicationWidgets_1.findWidgetApplications)([{ owner_id: req.user_id }, { widget_public: true }, ...(linked.length ? [{ id: (0, typeorm_1.In)(linked) }] : [])]);
    res.json({
        applications: apps.map(Application_1.toPublicApplication),
        configs: Object.fromEntries(apps.map((app) => [app.id, [(0, ApplicationWidgets_1.toClientWidgetConfig)(app, req.user_id)]])),
    });
});
exports.default = router;
//# sourceMappingURL=featured.js.map