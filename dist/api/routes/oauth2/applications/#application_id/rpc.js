"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const [app] = await (0, Application_1.findPublicApplications)([req.params.application_id]);
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    res.json({ ...app, rpc_origins: [] });
});
exports.default = router;
//# sourceMappingURL=rpc.js.map