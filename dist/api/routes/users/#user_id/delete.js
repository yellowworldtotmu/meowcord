"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_2 = require("@spacebar/util");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    requestBody: "InstanceUserDeleteSchema",
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const sw = extensions_1.Stopwatch.startNew();
    const body = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: { id: true, rights: true },
    });
    if (!(0, util_1.canActOn)({ id: req.user_id, rights: req.rights.bitfield }, user, await (0, util_2.loadStaffRoles)()))
        throw new HTTPError_1.HTTPError("You can't delete staff at or above your own role", 403);
    await (0, util_1.removeAccount)(user.id, { actor_id: req.user_id, reason: body?.reason, persistInstanceBan: body?.persistInstanceBan });
    console.log(`[Instance ban] User ${req.user_id} deleted user ${user.id} from instance in ${sw.elapsed().toString()}`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=delete.js.map