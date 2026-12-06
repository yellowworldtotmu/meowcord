"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), (req, res) => {
    // TODO:
    res.status(200).send({ guild_affinities: [] });
});
exports.default = router;
//# sourceMappingURL=guilds.js.map