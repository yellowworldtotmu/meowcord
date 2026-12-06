"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "InstanceStatsResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
    spacebarOnly: true,
}), async (req, res) => {
    if (!util_1.Config.get().security.statsWorldReadable) {
        const rights = await (0, util_1.getRights)(req.user_id);
        rights.hasThrow("VIEW_SERVER_STATS");
    }
    res.json({
        counts: {
            user: await database_1.User.count({ where: { federated_instance: (0, typeorm_1.IsNull)() } }),
            guild: await database_1.Guild.count({ where: { federated_instance: (0, typeorm_1.IsNull)() } }),
            message: await database_1.Message.count(),
            members: await database_1.Member.count(),
        },
    });
});
exports.default = router;
//# sourceMappingURL=stats.js.map