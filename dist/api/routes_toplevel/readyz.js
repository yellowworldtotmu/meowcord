"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const readiness_1 = require("../util/utility/readiness");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return res.sendStatus((await (0, readiness_1.databaseReady)((0, database_1.getDatabase)())) ? 200 : 503);
});
exports.default = router;
//# sourceMappingURL=readyz.js.map