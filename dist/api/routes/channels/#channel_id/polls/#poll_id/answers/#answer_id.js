"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    query: { after: { type: "string" }, limit: { type: "number" } },
}), async (req, res) => {
    const { poll_id, answer_id, channel_id } = req.params;
    const message = await database_1.Message.findOne({ where: { id: poll_id, channel_id } });
    if (!message?.poll)
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const after = req.query.after ? BigInt(`${req.query.after}`) : 0n;
    const counts = (message.poll.results?.answer_counts ?? []);
    const voters = (counts.find((answer) => Number(answer.id) === Number(answer_id))?.voters ?? []).filter((id) => BigInt(id) > after);
    const users = voters.length ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(voters) }, order: { id: "ASC" }, take: limit }) : [];
    res.json({ users: users.map((user) => user.toPublicUser()) });
});
exports.default = router;
//# sourceMappingURL=#answer_id.js.map