"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const activities_1 = require("@spacebar/api/activities");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json(await (0, activities_1.activityShelf)(req.user_id));
});
exports.default = router;
//# sourceMappingURL=shelf.js.map