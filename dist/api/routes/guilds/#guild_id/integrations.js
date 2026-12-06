"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const guildId = req.params.guild_id;
    const bots = await database_1.Member.find({
        where: { guild_id: guildId, user: { bot: true } },
        select: { id: true, joined_at: true },
    });
    const applications = bots.length
        ? await database_1.Application.find({
            where: { id: (0, typeorm_1.In)(bots.map((b) => b.id)) },
            relations: { bot: true, owner: true },
        })
        : [];
    const roles = applications.length ? await database_1.Role.find({ where: { guild_id: guildId, managed: true } }) : [];
    res.json(applications.map((app) => ({
        id: app.id,
        type: "discord",
        name: app.name,
        account: { id: app.id, name: app.name },
        enabled: true,
        scopes: ["bot", "applications.commands"],
        role_id: roles.find((r) => r.tags?.bot_id === app.id)?.id,
        user: app.owner?.toPublicUser(),
        application: {
            id: app.id,
            name: app.name,
            icon: app.icon ?? null,
            description: app.description ?? "",
            summary: app.summary ?? "",
            type: null,
            flags: app.flags ?? 0,
            bot: app.bot?.toPublicUser(),
        },
    })));
});
router.delete("/:integration_id", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const guildId = req.params.guild_id;
    const integrationId = req.params.integration_id;
    if (!(await database_1.Member.exists({
        where: { guild_id: guildId, id: integrationId, user: { bot: true } },
    })))
        throw util_1.DiscordApiErrors.UNKNOWN_INTEGRATION;
    const app = await database_1.Application.findOne({
        where: { id: integrationId },
        select: { id: true, name: true },
    });
    await database_1.Member.removeFromGuild(integrationId, guildId);
    const reason = req.headers["x-audit-log-reason"];
    await database_1.AuditLog.log({
        guild_id: guildId,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.INTEGRATION_DELETE,
        target_id: integrationId,
        changes: database_1.AuditLog.diff({ type: "discord", name: app?.name }, {}, ["type", "name"]),
        reason,
    });
    await database_1.AuditLog.log({
        guild_id: guildId,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_KICK,
        target_id: integrationId,
        reason,
    });
    await (0, util_1.emitEvent)({
        event: "GUILD_INTEGRATIONS_UPDATE",
        guild_id: guildId,
        data: { guild_id: guildId },
    });
    await (0, ApplicationCommands_1.emitCommandIndexUpdate)(integrationId, guildId);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=integrations.js.map