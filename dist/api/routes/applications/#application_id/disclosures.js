"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    if (!(await database_1.Application.exists({ where: { id: req.params.application_id } })))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    res.json({ disclosures: [], acked_disclosures: [], all_acked: true });
});
router.post("/", (0, middlewares_1.route)({}), async (_req, res) => {
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=disclosures.js.map