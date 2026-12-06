"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const userId = req.params.user_id === "@me" ? req.user_id : req.params.user_id;
    res.json({ identities: await (0, ApplicationWidgets_1.listUserIdentities)(userId, req.user_id) });
});
exports.default = router;
//# sourceMappingURL=application-identities.js.map