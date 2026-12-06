"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const app = await database_1.Application.findOne({
        where: { id: req.params.application_id },
        relations: { bot: true },
    });
    if (!app || !(await (0, Application_1.isDirectoryApplication)(app)))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    res.json(await (0, Application_1.toDirectoryApplication)(app));
});
exports.default = router;
//# sourceMappingURL=index.js.map