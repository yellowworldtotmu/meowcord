"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const raw = req.query.application_ids;
    const ids = (Array.isArray(raw) ? raw : [raw])
        .flatMap((x) => String(x ?? "").split(","))
        .filter((id) => /^\d{1,20}$/.test(id))
        .slice(0, 100);
    res.json(await (0, Application_1.findPublicApplications)(ids));
});
exports.default = router;
//# sourceMappingURL=public.js.map