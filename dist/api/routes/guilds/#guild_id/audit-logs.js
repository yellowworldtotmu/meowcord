"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const schemas_1 = require("@spacebar/schemas");
const database_1 = require("@spacebar/database");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    permission: "VIEW_AUDIT_LOG",
    query: {
        before: {
            required: false,
            type: "string",
            description: "Entries before this ID",
        },
        after: {
            required: false,
            type: "string",
            description: "Entries after this ID",
        },
        limit: {
            required: false,
            type: "number",
            description: "Amount of results to return",
            default: 50,
        },
        user_id: {
            required: false,
            type: "string",
            description: "User ID of the user taking the action",
        },
        target_id: {
            required: false,
            type: "string",
            description: "User ID of the user targeted by the action",
        },
        action_type: {
            required: false,
            type: "number",
            description: "Type of audit log event",
        },
    },
    responses: {
        200: {
            body: "AuditLogResponse",
        },
    },
}), async (req, res) => {
    const guildId = req.params.guild_id;
    const requestedLimit = Number(req.query.limit ?? 50);
    const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50;
    const direction = req.query.before ? "DESC" : req.query.after ? "ASC" : "DESC";
    const directionality = req.query.before ? { id: (0, typeorm_1.LessThan)(req.query.before) } : req.query.after ? { id: (0, typeorm_1.MoreThan)(req.query.after) } : undefined;
    const query = {
        where: {
            guild_id: guildId,
            ...(directionality ?? {}),
        },
        order: {
            id: direction,
        },
        take: limit,
    };
    if (req.query.user_id)
        query.where.user_id = req.query.user_id;
    if (req.query.target_id)
        query.where.target_id = req.query.target_id;
    if (req.query.action_type)
        query.where.action_type = Number(req.query.action_type);
    const auditLogEntries = (await database_1.AuditLog.find(query)).map((x) => x.toAuditLogEntry());
    const targetIds = (types) => [...new Set(auditLogEntries.filter((e) => types.includes(e.action_type) && e.target_id).map((e) => e.target_id))];
    const integrationIds = targetIds([schemas_1.AuditLogEvents.INTEGRATION_CREATE, schemas_1.AuditLogEvents.INTEGRATION_UPDATE, schemas_1.AuditLogEvents.INTEGRATION_DELETE]);
    const webhookIds = targetIds([schemas_1.AuditLogEvents.WEBHOOK_CREATE, schemas_1.AuditLogEvents.WEBHOOK_UPDATE, schemas_1.AuditLogEvents.WEBHOOK_DELETE]);
    const threadIds = targetIds([schemas_1.AuditLogEvents.THREAD_CREATE, schemas_1.AuditLogEvents.THREAD_UPDATE, schemas_1.AuditLogEvents.THREAD_DELETE]);
    const eventIds = targetIds([schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_CREATE, schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_UPDATE, schemas_1.AuditLogEvents.GUILD_SCHEDULED_EVENT_DELETE]);
    const ruleIds = targetIds([schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_CREATE, schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_UPDATE, schemas_1.AuditLogEvents.AUTO_MODERATION_RULE_DELETE]);
    const [applications, webhooks, threads, events, rules] = await Promise.all([
        integrationIds.length ? database_1.Application.find({ where: { id: (0, typeorm_1.In)(integrationIds) }, select: { id: true, name: true } }) : [],
        webhookIds.length ? database_1.Webhook.find({ where: { id: (0, typeorm_1.In)(webhookIds), guild_id: guildId } }) : [],
        threadIds.length ? database_1.Channel.find({ where: { id: (0, typeorm_1.In)(threadIds), guild_id: guildId } }) : [],
        eventIds.length ? database_1.GuildScheduledEvent.find({ where: { id: (0, typeorm_1.In)(eventIds), guild_id: guildId } }) : [],
        ruleIds.length ? database_1.AutomodRule.find({ where: { id: (0, typeorm_1.In)(ruleIds), guild_id: guildId } }) : [],
    ]);
    const resp = {
        audit_log_entries: auditLogEntries,
        users: [],
        integrations: applications.map((app) => ({
            id: app.id,
            type: "discord",
            name: app.name,
            account: { id: app.id, name: app.name },
            application_id: app.id,
        })),
        webhooks: webhooks.map((webhook) => (0, Webhook_1.webhookToJSON)(webhook, { withToken: false, withUser: false })),
        guild_scheduled_events: events.map((event) => event.toJSON()),
        threads: threads.filter((thread) => thread.isThread()).map((thread) => thread.toJSON()),
        application_commands: [],
        auto_moderation_rules: rules.map((rule) => rule.toJSON()),
    };
    resp.users = (await database_1.User.find({
        where: {
            id: (0, typeorm_1.In)(auditLogEntries.flatMap((ale) => [ale.user_id, ale.target_id]).filter((x) => x != null)),
        },
    })).map((x) => x.toPartialUser());
    res.json(resp);
});
exports.default = router;
//# sourceMappingURL=audit-logs.js.map