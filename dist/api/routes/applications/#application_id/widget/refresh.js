"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// Widget data is pushed by the application and read on every profile fetch, so there's nothing to refresh.
router.post("/", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const [app] = await (0, ApplicationWidgets_1.findWidgetApplications)({ id: req.params.application_id }, 1);
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=refresh.js.map