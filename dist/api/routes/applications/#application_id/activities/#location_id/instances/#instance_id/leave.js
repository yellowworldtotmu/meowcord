"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const instance = await database_1.ActivityInstances.find(req.params.application_id, req.params.instance_id);
    const { session_id } = (req.body ?? {});
    if (instance)
        await database_1.ActivityInstances.leave(instance, req.user_id, typeof session_id === "string" ? session_id : undefined);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=leave.js.map