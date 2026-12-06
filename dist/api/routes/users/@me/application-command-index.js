"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const authorizations = await database_1.ApplicationAuthorization.find({
        where: { user_id: req.user_id, integration_type: 1 },
        select: { application_id: true },
    });
    res.json(await (0, ApplicationCommands_1.buildCommandIndex)(authorizations.map((a) => a.application_id), { integrationType: 1 }));
});
exports.default = router;
//# sourceMappingURL=application-command-index.js.map