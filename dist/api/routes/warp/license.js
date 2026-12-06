"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
// Don't care, maybe some day figure out the response schema, but we have no good way to respond to this
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
    },
    spacebarOnly: false, // Not part of public openapi
}), (req, res) => {
    // TODO:
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=license.js.map