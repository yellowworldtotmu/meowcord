"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, global_name: true },
    });
    res.json({
        username: await database_1.User.suggestUsername(user.global_name || user.username, req.user_id),
    });
});
exports.default = router;
//# sourceMappingURL=pomelo-suggestions.js.map