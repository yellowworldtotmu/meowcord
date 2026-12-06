"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const AUDIT_KEYS = ["name", "event_type", "trigger_type", "trigger_metadata", "actions", "enabled", "exempt_roles", "exempt_channels"];
const findRule = async (guild_id, rule_id) => {
    const rule = /^\d{1,20}$/.test(rule_id) ? await database_1.AutomodRule.findOne({ where: { id: rule_id, guild_id } }) : null;
    if (!rule)
        throw new HTTPError_1.HTTPError("Unknown Auto Moderation Rule", 404);
    return rule;
};
const emitRule = (event, rule) => (0, util_1.emitEvent)({ event, guild_id: rule.guild_id, data: rule.toJSON() });
router.get("/", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        200: {
            body: "AutomodRuleSchemaWithId[]",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const rules = await database_1.AutomodRule.find({
        where: { guild_id },
        order: { position: "ASC", id: "ASC" },
    });
    return res.json(rules.map((rule) => rule.toJSON()));
});
router.post("/validate", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        200: {
            body: "AutomodRuleSchemaWithId",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const existing = req.body?.id ? await database_1.AutomodRule.findOne({ where: { id: String(req.body.id), guild_id } }) : null;
    const data = await (0, util_2.validateAutomodRule)(guild_id, req.body ?? {}, existing ?? undefined);
    return res.json({
        id: existing?.id ?? req.body?.id ?? null,
        guild_id,
        creator_id: existing?.creator_id ?? req.user_id,
        position: existing?.position ?? 0,
        ...data,
    });
});
router.get("/:rule_id", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        200: {
            body: "AutomodRuleSchemaWithId",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, rule_id } = req.params;
    return res.json((await findRule(guild_id, rule_id)).toJSON());
});
router.post("/", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        200: {
            body: "AutomodRuleSchemaWithId",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const data = await (0, util_2.validateAutomodRule)(guild_id, req.body ?? {});
    const position = Number.isInteger(req.body?.position) ? req.body.position : await database_1.AutomodRule.count({ where: { guild_id } });
    const rule = await database_1.AutomodRule.create({
        ...data,
        guild_id,
        creator_id: req.user_id,
        position,
    }).save();
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_CREATE,
        target_id: rule.id,
        changes: database_1.AuditLog.diff({}, rule.toJSON(), AUDIT_KEYS),
        reason: req.headers["x-audit-log-reason"],
    });
    await emitRule("AUTO_MODERATION_RULE_CREATE", rule);
    return res.json(rule.toJSON());
});
router.patch("/:rule_id", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        200: {
            body: "AutomodRuleSchemaWithId",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, rule_id } = req.params;
    const rule = await findRule(guild_id, rule_id);
    const before = rule.toJSON();
    const data = await (0, util_2.validateAutomodRule)(guild_id, req.body ?? {}, rule);
    Object.assign(rule, data);
    if (Number.isInteger(req.body?.position))
        rule.position = req.body.position;
    await rule.save();
    const changes = database_1.AuditLog.diff(before, rule.toJSON(), AUDIT_KEYS);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_UPDATE,
            target_id: rule.id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    await emitRule("AUTO_MODERATION_RULE_UPDATE", rule);
    return res.json(rule.toJSON());
});
router.delete("/:rule_id", (0, middlewares_1.route)({
    permission: ["MANAGE_GUILD"],
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, rule_id } = req.params;
    const rule = await findRule(guild_id, rule_id);
    await database_1.AutomodRule.delete({ id: rule.id, guild_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_DELETE,
        target_id: rule.id,
        changes: database_1.AuditLog.diff(rule.toJSON(), {}, AUDIT_KEYS),
        reason: req.headers["x-audit-log-reason"],
    });
    await emitRule("AUTO_MODERATION_RULE_DELETE", rule);
    return res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=rules.js.map