"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: false, // not part of public openapi
    authentication: "never",
}), async (req, res) => {
    const { page, incidents } = await (0, util_1.getStatusSummary)();
    res.json({ page, incidents });
});
exports.default = router;
//# sourceMappingURL=unresolved.json.js.map