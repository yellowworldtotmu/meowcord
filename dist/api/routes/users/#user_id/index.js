"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "PublicUser",
        },
    },
}), async (req, res) => {
    const { user_id } = req.params;
    res.json(await database_1.User.getPublicUser(user_id));
});
exports.default = router;
//# sourceMappingURL=index.js.map