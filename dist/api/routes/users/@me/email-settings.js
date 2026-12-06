"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const DEFAULT_CATEGORIES = {
    social: true,
    communication: true,
    tips: false,
    updates_and_announcements: false,
    recommendations_and_events: false,
    family_center_digest: false,
};
const load = (user_id) => database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, account_preferences: true } });
const serialize = (user) => ({
    categories: { ...DEFAULT_CATEGORIES, ...user.account_preferences?.email_categories },
    initialized: !!user.account_preferences?.email_settings_initialized,
});
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    res.json(serialize(await load(req.user_id)));
});
router.patch("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { settings } = req.body;
    const user = await load(req.user_id);
    const email_categories = { ...user.account_preferences?.email_categories };
    for (const [category, enabled] of Object.entries(settings?.categories ?? {}))
        if (category in DEFAULT_CATEGORIES && typeof enabled === "boolean")
            email_categories[category] = enabled;
    user.account_preferences = {
        ...user.account_preferences,
        email_categories,
        email_settings_initialized: true,
    };
    await database_1.User.setAccountPreferences(req.user_id, { email_categories, email_settings_initialized: true });
    res.json(serialize(user));
});
exports.default = router;
//# sourceMappingURL=email-settings.js.map