"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    deprecated: true,
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    if (!(0, database_1.getDatabase)())
        return res.sendStatus(503);
    return res.sendStatus(200);
});
exports.default = router;
//# sourceMappingURL=healthz.js.map