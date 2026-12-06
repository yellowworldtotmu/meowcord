"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
const CONSENT_TYPES = ["usage_statistics", "personalization"];
const serialize = (consents = {}) => Object.fromEntries(CONSENT_TYPES.map((type) => [type, { consented: !!consents[type] }]));
const load = (user_id) => database_1.User.findOneOrFail({ where: { id: user_id }, select: { id: true, account_preferences: true } });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const user = await load(req.user_id);
    res.json(serialize(user.account_preferences?.consents));
});
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { grant, revoke } = req.body;
    const user = await load(req.user_id);
    const consents = { ...user.account_preferences?.consents };
    const list = (value) => (Array.isArray(value) ? value.filter((x) => CONSENT_TYPES.includes(x)) : []);
    for (const type of list(grant))
        consents[type] = true;
    for (const type of list(revoke))
        consents[type] = false;
    await database_1.User.setAccountPreferences(req.user_id, { consents });
    res.json(serialize(consents));
});
exports.default = router;
//# sourceMappingURL=consent.js.map