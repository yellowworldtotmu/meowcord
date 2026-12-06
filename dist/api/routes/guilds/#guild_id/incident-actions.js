"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_PAUSE = 24 * 60 * 60 * 1000;
router.put("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = (req.body ?? {});
    const parse = (key) => {
        const value = body[key];
        if (value == null)
            return null;
        const time = new Date(value).getTime();
        if (Number.isNaN(time) || time > Date.now() + MAX_PAUSE + 60_000)
            throw (0, util_1.FieldErrors)({
                [key]: { code: "BASE_TYPE_BAD_DATETIME", message: "Pauses can last at most 24 hours." },
            });
        return time <= Date.now() ? null : new Date(time).toISOString();
    };
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const active = (value) => !!value && new Date(value).getTime() > Date.now();
    const wasLocked = active(guild.incidents_data?.invites_disabled_until) || active(guild.incidents_data?.dms_disabled_until);
    const invites_disabled_until = parse("invites_disabled_until");
    const dms_disabled_until = parse("dms_disabled_until");
    guild.incidents_data = {
        ...(guild.incidents_data ?? { dm_spam_detected_at: null, raid_detected_at: null }),
        invites_disabled_until,
        dms_disabled_until,
        lockdown_duration_hours: invites_disabled_until || dms_disabled_until ? (body.lockdown_duration_hours ?? null) : null,
    };
    await guild.save();
    await database_1.Guild.emitUpdate(guild_id);
    const until = [invites_disabled_until, dms_disabled_until]
        .filter((value) => !!value)
        .sort()
        .pop();
    const channel_id = (0, util_2.safetyChannelId)(guild);
    if (channel_id && (until || wasLocked))
        await (0, util_2.postGuildSystemMessage)({
            guild_id,
            channel_id,
            author: await database_1.User.findOneOrFail({ where: { id: req.user_id } }),
            type: until ? schemas_1.MessageType.GUILD_INCIDENT_ALERT_MODE_ENABLED : schemas_1.MessageType.GUILD_INCIDENT_ALERT_MODE_DISABLED,
            content: until ?? "",
        });
    return res.json(guild.incidents_data);
});
exports.default = router;
//# sourceMappingURL=incident-actions.js.map