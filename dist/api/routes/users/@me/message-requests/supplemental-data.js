"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
    },
}), async (req, res) => {
    const raw = req.query.channel_ids;
    const ids = (Array.isArray(raw) ? raw : raw ? [raw] : []).map(String).slice(0, 25);
    const recipients = ids.length
        ? await database_1.Recipient.find({
            where: { user_id: req.user_id, channel_id: (0, typeorm_1.In)(ids) },
            select: { id: true, channel_id: true },
        })
        : [];
    const data = await Promise.all(recipients.map(async ({ channel_id }) => {
        const message = await database_1.Message.findOne({
            where: { channel_id },
            order: { id: "DESC" },
            relations: {
                author: true,
                attachments: true,
                mentions: true,
                mention_roles: true,
                sticker_items: true,
            },
        });
        return { channel_id, message_preview: message?.toPublicJSON(req.user_id) ?? null };
    }));
    res.json(data);
});
exports.default = router;
//# sourceMappingURL=supplemental-data.js.map