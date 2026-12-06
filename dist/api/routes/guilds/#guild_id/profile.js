"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const express_1 = require("express");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        "200": {
            body: "GuildProfileResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOne({ where: { id: guild_id } });
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    res.send((await guild.withPresenceCount()).toGuildProfile());
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "GuildProfileModifySchema",
    permission: "MANAGE_GUILD",
    responses: {
        "200": {
            body: "GuildProfileResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const profile = { ...(guild.profile ?? {}) };
    const auditKeys = ["name", "description", "icon"];
    const auditBefore = { name: guild.name, description: guild.description, icon: guild.icon };
    if (body.name != null)
        guild.name = body.name;
    if (body.description !== undefined)
        guild.description = body.description ?? undefined;
    if (body.icon !== undefined)
        guild.icon = body.icon ? await (0, util_1.handleFile)(`/icons/${guild_id}`, body.icon) : undefined;
    if (body.custom_banner !== undefined)
        profile.custom_banner_hash = body.custom_banner ? await (0, util_1.handleFile)(`/guild-space/${guild_id}/banner`, body.custom_banner) : null;
    if (body.visibility != null)
        profile.visibility = body.visibility;
    if (body.brand_color_primary !== undefined)
        profile.brand_color_primary = body.brand_color_primary;
    if (body.game_application_ids)
        profile.game_application_ids = body.game_application_ids;
    if (body.traits)
        profile.traits = body.traits.filter((trait) => trait?.label).map((trait, position) => ({ ...trait, position: trait.position ?? position }));
    guild.profile = profile;
    const tagChanged = (0, util_2.applyGuildTag)(guild, {
        tag: body.tag,
        badge: body.badge,
        badge_color_primary: body.badge_color_primary,
        badge_color_secondary: body.badge_color_secondary,
    });
    await guild.save();
    const changes = database_1.AuditLog.diff(auditBefore, guild, auditKeys);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.GUILD_UPDATE,
            target_id: guild_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    if (tagChanged)
        await (0, util_2.syncTagAdopters)(guild);
    await database_1.Guild.emitUpdate(guild_id);
    res.json((await guild.withPresenceCount()).toGuildProfile());
});
exports.default = router;
//# sourceMappingURL=profile.js.map