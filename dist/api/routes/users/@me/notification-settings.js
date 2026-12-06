"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const ACCOUNT_NOTIFICATION_FLAGS = 16 | 32;
const load = (user_id) => database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, account_preferences: true } });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const user = await load(req.user_id);
    res.json({ flags: user.account_preferences?.notification_flags ?? 0 });
});
router.patch("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { flags } = req.body;
    if (!Number.isInteger(flags) || flags < 0)
        throw (0, util_1.FieldErrors)({ flags: { code: "NUMBER_TYPE_COERCE", message: "Value is not a valid integer." } });
    const notification_flags = flags & ACCOUNT_NOTIFICATION_FLAGS;
    await database_1.User.setAccountPreferences(req.user_id, { notification_flags });
    await (0, util_1.emitEvent)({ event: "NOTIFICATION_SETTINGS_UPDATE", data: { flags: notification_flags }, user_id: req.user_id });
    res.json({ flags: notification_flags });
});
exports.default = router;
//# sourceMappingURL=notification-settings.js.map