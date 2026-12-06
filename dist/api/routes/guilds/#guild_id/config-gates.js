"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json({
        guild_verification_role_enabled: false,
        application_identity_linked_roles_enabled: false,
    });
});
exports.default = router;
//# sourceMappingURL=config-gates.js.map