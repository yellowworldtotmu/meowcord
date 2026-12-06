"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const SET_COMPLETED = 1;
const UNSET_COMPLETED = 2;
const DELETE_USER_MESSAGE = 3;
const SUBMIT_FEEDBACK = 4;
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: { body: "APIErrorResponse" },
        403: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const { message_id, channel_id, alert_action_type } = (req.body ?? {});
    if (![SET_COMPLETED, UNSET_COMPLETED, DELETE_USER_MESSAGE, SUBMIT_FEEDBACK].includes(Number(alert_action_type)))
        throw (0, util_1.FieldErrors)({
            alert_action_type: {
                code: "BASE_TYPE_CHOICES",
                message: "Value must be one of (1, 2, 3, 4).",
            },
        });
    if (!channel_id || !message_id)
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    (await (0, util_1.getPermission)(req.user_id, guild_id, channel_id)).hasThrow("MANAGE_MESSAGES");
    const message = await database_1.Message.findOne({
        where: { id: message_id, channel_id, guild_id, type: schemas_1.MessageType.AUTO_MODERATION_ACTION },
        relations: { author: true },
    });
    const embed = message?.embeds?.[0];
    if (!message || !embed || embed.type !== schemas_1.EmbedType.auto_moderation_message)
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    const fields = embed.fields ?? [];
    const existing = fields.find((field) => field.name === "alert_actions_execution");
    let state = { actions: {} };
    try {
        state = existing ? JSON.parse(existing.value) : state;
        state.actions ??= {};
    }
    catch {
        state = { actions: {} };
    }
    if (Number(alert_action_type) === UNSET_COMPLETED)
        delete state.actions[String(SET_COMPLETED)];
    else
        state.actions[String(alert_action_type)] = {
            actor: req.user_id,
            ts: new Date().toISOString(),
        };
    const value = JSON.stringify(state);
    embed.fields = existing
        ? fields.map((field) => (field === existing ? { ...field, value } : field))
        : [...fields, { name: "alert_actions_execution", value, inline: false }];
    message.embeds = [embed, ...message.embeds.slice(1)];
    await database_1.Message.update({ id: message.id }, { embeds: message.embeds });
    await (0, util_1.emitEvent)({
        event: "MESSAGE_UPDATE",
        channel_id,
        data: message.toJSON(),
    });
    return res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=alert-action.js.map