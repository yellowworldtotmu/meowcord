"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const start_1 = require("../conditional/start");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), (0, start_1.passwordlessStart)());
exports.default = router;
//# sourceMappingURL=start.js.map