"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ authentication: "optional" }), (req, res) => {
    res.json((0, util_1.getApexExperiments)(req.user_id));
});
exports.default = router;
//# sourceMappingURL=experiments.js.map