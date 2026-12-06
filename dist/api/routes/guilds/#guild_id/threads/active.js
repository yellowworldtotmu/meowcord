"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 403: {} } }), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const threads = (await database_1.Channel.find({ where: { guild_id, type: (0, typeorm_1.In)(util_1.THREAD_TYPES) } })).filter((t) => !t.thread_metadata?.archived);
    const joined = new Set((await database_1.ThreadMember.find({ where: { user_id: req.user_id, id: (0, typeorm_1.In)(threads.map((t) => t.id)) } })).map((m) => m.id));
    const parentPerms = new Map();
    const visible = [];
    for (const thread of threads) {
        if (!thread.parent_id)
            continue;
        if (!parentPerms.has(thread.parent_id))
            parentPerms.set(thread.parent_id, await (0, util_2.getPermission)(req.user_id, guild_id, thread.parent_id));
        const perms = parentPerms.get(thread.parent_id);
        if (!perms.has("VIEW_CHANNEL"))
            continue;
        if (thread.isPrivateThread() && !joined.has(thread.id) && !perms.has("MANAGE_THREADS"))
            continue;
        visible.push(thread);
    }
    const members = await database_1.ThreadMember.find({
        where: { user_id: req.user_id, id: (0, typeorm_1.In)(visible.map((t) => t.id)) },
    });
    return res.json({
        threads: visible.map((t) => t.toJSON()),
        members: members.map((m) => m.toJSON()),
    });
});
exports.default = router;
//# sourceMappingURL=active.js.map