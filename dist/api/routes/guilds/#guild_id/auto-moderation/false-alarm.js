"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        204: {},
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const { alert_message_id, reason } = (req.body ?? {});
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    guild.incidents_data = {
        invites_disabled_until: guild.incidents_data?.invites_disabled_until ?? null,
        dms_disabled_until: guild.incidents_data?.dms_disabled_until ?? null,
        lockdown_duration_hours: guild.incidents_data?.lockdown_duration_hours ?? null,
        raid_detected_at: null,
        dm_spam_detected_at: null,
    };
    await database_1.Guild.update({ id: guild_id }, { incidents_data: guild.incidents_data });
    await database_1.Guild.emitUpdate(guild_id);
    await (0, util_2.resolveGuildRaid)(guild_id, req.user_id);
    const alert = alert_message_id && /^\d{1,20}$/.test(alert_message_id)
        ? await database_1.Message.findOne({
            where: { id: alert_message_id, guild_id },
            relations: { author: true },
        })
        : null;
    const embed = alert?.embeds?.[0];
    if (alert && embed?.type === schemas_1.EmbedType.auto_moderation_notification) {
        embed.fields = [
            ...(embed.fields ?? []).filter((field) => field.name !== "resolved_reason"),
            { name: "resolved_reason", value: String(reason ?? "OTHER"), inline: false },
        ];
        await database_1.Message.update({ id: alert.id }, { embeds: alert.embeds });
        await (0, util_1.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id: alert.channel_id,
            data: alert.toJSON(),
        });
    }
    const channel_id = (0, util_2.safetyChannelId)(guild);
    if (channel_id)
        await (0, util_2.postGuildSystemMessage)({
            guild_id,
            channel_id,
            author: await database_1.User.findOneOrFail({ where: { id: req.user_id } }),
            type: schemas_1.MessageType.GUILD_INCIDENT_REPORT_FALSE_ALARM,
        });
    return res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=false-alarm.js.map