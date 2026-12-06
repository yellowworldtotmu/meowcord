"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "ProgramRewardsResponse",
        },
    },
    spacebarOnly: false,
}), (req, res) => {
    res.json({ rewards: [] });
});
exports.default = router;
//# sourceMappingURL=program-rewards.js.map