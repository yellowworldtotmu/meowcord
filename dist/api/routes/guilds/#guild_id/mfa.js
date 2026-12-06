"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "GuildMfaSchema",
    responses: {
        200: {
            body: "GuildMfaResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        401: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    if (body.level !== schemas_1.GuildMFALevel.NONE && body.level !== schemas_1.GuildMFALevel.ELEVATED)
        throw util_1.DiscordApiErrors.INVALID_FORM_BODY;
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
        relations: { emojis: true, roles: true, stickers: true },
    });
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    const rights = await (0, util_1.getRights)(req.user_id);
    if (!rights.has("MANAGE_GUILDS") && guild.owner_id !== req.user_id)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (guild.owner_id !== req.user_id)
        await (0, util_2.noteRightsBypass)(req, "MANAGE_GUILDS");
    const owner = req.user_id === guild.owner_id
        ? await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: { id: true, mfa_enabled: true },
        })
        : await database_1.User.findOneOrFail({
            where: { id: guild.owner_id },
            select: { id: true, mfa_enabled: true },
        });
    if (body.level === schemas_1.GuildMFALevel.ELEVATED && !owner.mfa_enabled)
        throw util_1.DiscordApiErrors.TWO_FACTOR_REQUIRED;
    const caller = req.user_id === guild.owner_id
        ? owner
        : await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: { id: true, mfa_enabled: true },
        });
    if (caller.mfa_enabled)
        await (0, util_2.requireMfa)(req);
    const auditBefore = { mfa_level: guild.mfa_level };
    guild.mfa_level = body.level;
    await guild.save();
    const changes = database_1.AuditLog.diff(auditBefore, guild, ["mfa_level"]);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.GUILD_UPDATE,
            target_id: guild_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    const data = guild.toJSON();
    delete data.template_id;
    await (0, util_1.emitEvent)({
        event: "GUILD_UPDATE",
        data: {
            ...data,
            afk_channel_id: data.afk_channel_id ?? undefined,
            public_updates_channel_id: data.public_updates_channel_id ?? undefined,
            rules_channel_id: data.rules_channel_id ?? undefined,
            system_channel_id: data.system_channel_id ?? undefined,
        },
        guild_id,
    });
    return res.json({ level: guild.mfa_level });
});
exports.default = router;
//# sourceMappingURL=mfa.js.map