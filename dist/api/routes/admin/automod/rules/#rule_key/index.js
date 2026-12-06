"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const AutomodConfiguration_1 = require("@spacebar/util/config/types/AutomodConfiguration");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
const ids = (entries, label) => {
    const cleaned = [...new Set(entries.map((entry) => entry.trim()).filter(Boolean))];
    const bad = cleaned.find((entry) => !/^\d{1,20}$/.test(entry));
    if (bad)
        throw new HTTPError_1.HTTPError(`${label} has an entry that isn't an ID: ${bad.slice(0, 40)}`, 400);
    return cleaned;
};
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    requestBody: "AdminAutomodRulePolicySchema",
    description: "Change one automod rule: its switch, its action where it has one, dry run, and who it skips. Lists replace the stored list. Thresholds stay in `PATCH /admin/automod/settings`.",
}), async (req, res) => {
    const key = req.params.rule_key;
    if (!AutomodConfiguration_1.AUTOMOD_POLICY_KEYS.includes(key))
        throw new HTTPError_1.HTTPError("Unknown automod rule", 404);
    const body = req.body;
    const definition = index_1.RULE_DEFINITIONS[key];
    const config = util_1.Config.get();
    const { automod } = config;
    const policy = Object.assign(new AutomodConfiguration_1.AutomodRulePolicy(), automod.policies[key]);
    const holder = definition.holder?.(automod);
    if (body.action !== undefined) {
        if (!definition.actions || !holder)
            throw new HTTPError_1.HTTPError("This rule has no action to choose", 400);
        if (!definition.actions.includes(body.action))
            throw new HTTPError_1.HTTPError("This rule can't take that action", 400);
        holder.action = body.action;
    }
    if (body.enabled !== undefined) {
        if (holder && definition.switchKey)
            holder[definition.switchKey] = body.enabled;
        else
            policy.enabled = body.enabled;
    }
    for (const field of ["dryRun", "exemptStaff", "exemptBots", "exemptVerifiedEmail"])
        if (body[field] !== undefined)
            policy[field] = body[field];
    if (body.exemptAccountAgeDays !== undefined)
        policy.exemptAccountAgeDays = Math.round(body.exemptAccountAgeDays);
    if (body.exemptUserIds !== undefined)
        policy.exemptUserIds = ids(body.exemptUserIds, "Exempt users");
    if (body.exemptGuildIds !== undefined)
        policy.exemptGuildIds = ids(body.exemptGuildIds, "Exempt servers");
    automod.policies[key] = policy;
    await util_1.Config.set({ automod });
    res.json((0, index_1.describeRule)(key));
});
exports.default = router;
//# sourceMappingURL=index.js.map