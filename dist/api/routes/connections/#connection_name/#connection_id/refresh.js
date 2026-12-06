"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), (req, res) => {
    // TODO:
    // const { connection_name, connection_id } = req.params;
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=refresh.js.map