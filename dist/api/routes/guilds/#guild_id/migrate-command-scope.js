"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (_req, res) => {
    res.json({ integration_ids_with_app_commands: [] });
});
exports.default = router;
//# sourceMappingURL=migrate-command-scope.js.map