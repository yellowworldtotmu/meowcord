"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    await (0, util_1.requireAccountPassword)(req);
    await database_1.User.update({ id: req.user_id }, { disabled: true });
    res.sendStatus(204);
    await (0, util_1.revokeSessions)(req.user_id);
});
exports.default = router;
//# sourceMappingURL=disable.js.map