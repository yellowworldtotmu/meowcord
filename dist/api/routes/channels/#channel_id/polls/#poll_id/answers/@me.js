"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({ requestBody: "PollUserAnswersSchema", permission: "VIEW_CHANNEL" }), async (req, res) => {
    const payload = req.body;
    const { poll_id, channel_id } = req.params;
    const answerIds = [...new Set(payload.answer_ids.map(Number))];
    const events = await database_1.Message.mutate({ id: poll_id, channel_id }, (message) => {
        const events = [];
        if (!message?.poll)
            throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
        if (message.poll.results?.is_finalized || new Date() > new Date(message.poll.expiry))
            throw util_1.DiscordApiErrors.POLL_EXPIRED;
        if (answerIds.some((id) => !message.poll.answers.some((answer) => Number(answer.answer_id) === id))) {
            const errors = {};
            errors["answer_ids"] = (0, util_1.makeObjectErrorContent)("BASE_TYPE_CHOICES", "Invalid poll answer.");
            throw new util_1.FieldError(50035, "Invalid form body", errors);
        }
        if (!message.poll.allow_multiselect && answerIds.length > 1) {
            const errors = {};
            errors["answer_ids"] = (0, util_1.makeObjectErrorContent)("CANNOT_ADD_MULTIPLE_POLL_ANSWERS", "Multiple votes are not allowed for this poll.");
            throw new util_1.FieldError(50035, "Invalid form body", errors);
        }
        message.poll.results ??= { is_finalized: false, answer_counts: [] };
        const counts = message.poll.results.answer_counts;
        const data = (answer_id) => ({
            answer_id,
            channel_id,
            message_id: poll_id,
            user_id: req.user_id,
            guild_id: message.guild_id,
        });
        for (const id of answerIds) {
            let count = counts.find((answer) => Number(answer.id) === id);
            if (!count) {
                count = { id, count: 0, voters: [] };
                counts.push(count);
            }
            if (count.voters.includes(req.user_id))
                continue;
            count.voters.push(req.user_id);
            count.count = count.voters.length;
            events.push({ event: "MESSAGE_POLL_VOTE_ADD", channel_id, data: data(id) });
        }
        for (const count of counts.filter((answer) => !answerIds.includes(Number(answer.id)) && answer.voters.includes(req.user_id))) {
            count.voters = count.voters.filter((voter) => voter !== req.user_id);
            count.count = count.voters.length;
            events.push({
                event: "MESSAGE_POLL_VOTE_REMOVE",
                channel_id,
                data: data(Number(count.id)),
            });
        }
        message.poll.results.answer_counts = counts.filter((answer) => answer.count > 0);
        return events;
    });
    for (const event of events)
        await (0, util_1.emitEvent)(event);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=@me.js.map