"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const ProfileWidgetSelection_1 = require("@spacebar/api/util/handlers/ProfileWidgetSelection");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, profile_widgets: true },
    });
    res.json({ widgets: user.profile_widgets ?? [] });
});
router.put("/", (0, middlewares_1.route)({ responses: { 200: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    const next = await (0, ProfileWidgetSelection_1.validateProfileWidgetSelection)(req.user_id, req.body?.widgets);
    await database_1.User.update({ id: req.user_id }, { profile_widgets: next });
    res.json({ widgets: next });
});
exports.default = router;
//# sourceMappingURL=index.js.map