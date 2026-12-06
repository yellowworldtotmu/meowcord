"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const SavedMessages_1 = require("@spacebar/api/util/handlers/SavedMessages");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" } },
    query: {
        before: { type: "string", description: "Only bookmarks saved before this time" },
        limit: { type: "number", description: "How many bookmarks to return, 1 to 100 (default 25)" },
    },
}), async (req, res) => {
    const before = typeof req.query.before === "string" && req.query.before !== "" ? new Date(req.query.before) : null;
    if (before && Number.isNaN(before.getTime()))
        throw (0, util_1.FieldErrors)({ before: { code: "BASE_TYPE_INVALID", message: "Not a valid timestamp." } });
    const requested = Number(req.query.limit ?? 25);
    const limit = Number.isInteger(requested) ? Math.min(100, Math.max(1, requested)) : 25;
    const saved = await database_1.SavedMessage.find({
        where: { user_id: req.user_id, due_at: (0, typeorm_1.IsNull)(), ...(before ? { saved_at: (0, typeorm_1.LessThan)(before) } : {}) },
        order: { saved_at: "DESC", message_id: "DESC" },
        take: limit + 1,
    });
    res.json({ results: await (0, SavedMessages_1.savedMessageResults)(saved.slice(0, limit), req.user_id), has_more: saved.length > limit });
});
exports.default = router;
//# sourceMappingURL=bookmarks.js.map