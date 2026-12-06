"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const SavedMessages_1 = require("@spacebar/api/util/handlers/SavedMessages");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: { 200: {} },
    query: {
        bookmark_ids: {
            type: "boolean",
            description: "Return reminders in full and bookmarks as message ids, which /saved-messages/bookmarks pages through",
        },
    },
}), async (req, res) => {
    if (String(req.query.bookmark_ids) !== "true") {
        const saved = await database_1.SavedMessage.find({ where: { user_id: req.user_id }, order: { saved_at: "DESC" } });
        return res.json({ results: await (0, SavedMessages_1.savedMessageResults)(saved, req.user_id) });
    }
    const [reminders, bookmarks] = await Promise.all([
        database_1.SavedMessage.find({ where: { user_id: req.user_id, due_at: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }, order: { due_at: "ASC" } }),
        database_1.SavedMessage.find({ select: { message_id: true }, where: { user_id: req.user_id, due_at: (0, typeorm_1.IsNull)() }, order: { saved_at: "DESC" } }),
    ]);
    res.json({
        reminders: await (0, SavedMessages_1.savedMessageResults)(reminders, req.user_id),
        bookmark_ids: bookmarks.map((entry) => entry.message_id),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map