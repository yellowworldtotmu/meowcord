"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const messages_1 = require("./messages");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: public read receipts & privacy scoping
// TODO: send read state event to all channel members
// TODO: advance-only notification cursor
router.post("/", messages_1.messageUpload.any(), middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    requestBody: "PostDataSchema",
    permission: "VIEW_CHANNEL",
    responses: {
        200: {},
        403: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const ids = [...new Set(req.body.thread_ids ?? [])].slice(0, 100);
    const threads = await database_1.Channel.find({ where: { id: (0, typeorm_1.In)(ids), parent_id: channel_id } });
    const guild_id = threads[0]?.guild_id;
    const lastIds = threads.map((t) => t.last_message_id).filter((id) => !!id && !ids.includes(id));
    const relations = {
        author: true,
        attachments: true,
        sticker_items: true,
        mentions: true,
        mention_roles: true,
        mention_channels: true,
        webhook: true,
    };
    const [firstMessages, lastMessages, owners] = await Promise.all([
        database_1.Message.find({ where: { id: (0, typeorm_1.In)(threads.map((t) => t.id)) }, relations }),
        lastIds.length ? database_1.Message.find({ where: { id: (0, typeorm_1.In)(lastIds) }, relations }) : Promise.resolve([]),
        guild_id
            ? database_1.Member.find({
                where: {
                    guild_id,
                    id: (0, typeorm_1.In)([...new Set(threads.map((t) => t.owner_id).filter((id) => !!id))]),
                },
                relations: { user: true, roles: true },
            })
            : Promise.resolve([]),
    ]);
    const byId = new Map([...firstMessages, ...lastMessages].map((m) => [m.id, m]));
    const objRet = { threads: {} };
    for (const thread of threads) {
        const owner = owners.find(({ id }) => id === thread.owner_id);
        const last = thread.last_message_id ? byId.get(thread.last_message_id) : undefined;
        objRet.threads[thread.id] = {
            owner: owner
                ? {
                    ...owner.toPublicMember(),
                    roles: owner.roles.filter((r) => r.id !== guild_id).map((r) => r.id),
                }
                : null,
            first_message: byId.get(thread.id)?.toPublicJSON(req.user_id) ?? null,
            most_recent_message: last && last.id !== thread.id ? last.toPublicJSON(req.user_id) : null,
        };
    }
    return res.json(objRet);
});
exports.default = router;
//# sourceMappingURL=post-data.js.map