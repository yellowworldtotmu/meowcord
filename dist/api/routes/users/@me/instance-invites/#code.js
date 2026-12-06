"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Revoke one of your instance invites. Unused uses go back to your remaining invites",
    responses: { 204: {}, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const code = String(req.params.code);
    if (!(0, util_1.isInviteCode)(code) || !(await database_1.InstanceInvite.exists({ where: { code, creator_id: req.user_id, staff: false } })))
        throw new HTTPError_1.HTTPError("Unknown invite", 404);
    await (0, util_1.revokeInvite)(code, req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#code.js.map