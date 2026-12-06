"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json((0, util_1.guildPowerupEntitlements)(req.params.guild_id, req.user_id));
});
exports.default = router;
//# sourceMappingURL=powerups.js.map