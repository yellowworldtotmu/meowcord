"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "Public status page summary (statuspage.io compatible): overall status, components, open incidents, maintenance and recent history",
}), async (req, res) => {
    res.set("Cache-Control", "public, max-age=30");
    res.json(await (0, util_1.getStatusSummary)());
});
exports.default = router;
//# sourceMappingURL=summary.json.js.map