"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const SavedMessages_1 = require("@spacebar/api/util/handlers/SavedMessages");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const message = await database_1.Message.findOne({
        where: { id: message_id, channel_id },
        relations: SavedMessages_1.savedMessageRelations,
    });
    if (!message || !(await (0, SavedMessages_1.canReadMessage)(req.user_id, message)))
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    const rawDue = req.body?.due_at;
    const due_at = rawDue == null ? null : new Date(rawDue);
    if (due_at && (Number.isNaN(due_at.getTime()) || due_at.getTime() <= Date.now()))
        throw (0, util_1.FieldErrors)({
            due_at: { code: "BASE_TYPE_INVALID", message: "Reminders must be set in the future." },
        });
    const existing = await database_1.SavedMessage.findOne({ where: { user_id: req.user_id, message_id } });
    if (!existing && (await database_1.SavedMessage.count({ where: { user_id: req.user_id } })) >= util_1.SAVED_MESSAGE_LIMIT)
        throw new HTTPError_1.HTTPError(`Maximum number of saved messages reached (${util_1.SAVED_MESSAGE_LIMIT})`, 400);
    if (due_at && !existing?.due_at && (await database_1.SavedMessage.count({ where: { user_id: req.user_id, due_at: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) } })) >= util_1.MESSAGE_REMINDER_LIMIT)
        throw new HTTPError_1.HTTPError(`Maximum number of reminders reached (${util_1.MESSAGE_REMINDER_LIMIT})`, 400);
    const saved = existing ??
        database_1.SavedMessage.create({
            user_id: req.user_id,
            channel_id,
            message_id,
            saved_at: new Date(),
            notes: null,
        });
    saved.due_at = due_at;
    await saved.save();
    const result = (0, SavedMessages_1.savedMessageResult)(saved, message, req.user_id);
    await (0, util_1.emitEvent)({ event: "SAVED_MESSAGE_CREATE", user_id: req.user_id, data: result });
    res.json(result);
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {} } }), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const { affected } = await database_1.SavedMessage.delete({ user_id: req.user_id, message_id });
    if (affected)
        await (0, util_1.emitEvent)({
            event: "SAVED_MESSAGE_DELETE",
            user_id: req.user_id,
            data: { channel_id, message_id },
        });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#message_id.js.map