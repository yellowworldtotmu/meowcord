"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const JoinReason_1 = require("@spacebar/util/util/JoinReason");
const router = (0, express_1.Router)({ mergeParams: true });
const STATUSES = ["pending", "approved", "rejected", "all", "low_effort"];
const DUPLICATE_WINDOW = 7 * 24 * 60 * 60 * 1000;
const LOW_EFFORT_SCAN = 1000;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Accounts that gave a reason for joining or wait for approval, newest first, with low-effort signals",
    query: {
        status: { type: "string", required: false, description: "pending | approved | rejected | all | low_effort" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
    },
}), async (req, res) => {
    const status = STATUSES.includes(String(req.query.status)) ? String(req.query.status) : "pending";
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const recent = await database_1.User.find({
        where: { created_at: (0, typeorm_1.MoreThan)(new Date(Date.now() - DUPLICATE_WINDOW)), join_reason: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
        select: { id: true, join_reason: true },
        take: 5000,
    });
    const seen = new Map();
    for (const user of recent) {
        const key = (0, JoinReason_1.normalizeJoinReason)(user.join_reason ?? "");
        if (key)
            seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    const select = {
        id: true,
        username: true,
        discriminator: true,
        global_name: true,
        avatar: true,
        created_at: true,
        join_reason: true,
        join_status: true,
        disabled: true,
        bot: true,
    };
    const where = status === "pending" || status === "approved" || status === "rejected"
        ? { join_status: status }
        : status === "low_effort"
            ? { join_reason: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()), join_status: (0, typeorm_1.Not)("rejected") }
            : [{ join_reason: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }, { join_status: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }];
    const describe = (user) => {
        const signals = (0, JoinReason_1.joinReasonSignals)(user.join_reason, (seen.get((0, JoinReason_1.normalizeJoinReason)(user.join_reason ?? "")) ?? 1) - 1);
        return {
            id: user.id,
            username: user.username,
            discriminator: user.discriminator,
            global_name: user.global_name ?? null,
            avatar: user.avatar ?? null,
            created_at: user.created_at,
            join_reason: user.join_reason ?? null,
            join_status: user.join_status ?? null,
            disabled: user.disabled,
            bot: user.bot,
            low_effort: signals.length > 0,
            signals: signals.map((signal) => ({ id: signal, label: JoinReason_1.JOIN_REASON_SIGNAL_LABELS[signal] })),
        };
    };
    if (status === "low_effort") {
        const candidates = (await database_1.User.find({ where, select, order: { created_at: "DESC" }, take: LOW_EFFORT_SCAN })).map(describe).filter((user) => user.low_effort);
        return res.json({ total: candidates.length, users: candidates.slice(offset, offset + limit) });
    }
    const [users, total] = await database_1.User.findAndCount({ where, select, order: { created_at: "DESC" }, take: limit, skip: offset });
    res.json({ total, users: users.map(describe) });
});
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminJoinRequestActionSchema",
    description: "Approve or reject accounts. Rejected accounts can't sign in.",
}), async (req, res) => {
    const { user_ids, action } = req.body;
    const [users, snap] = await Promise.all([database_1.User.find({ where: { id: (0, typeorm_1.In)(user_ids) }, select: { id: true, rights: true } }), (0, util_2.loadStaffRoles)()]);
    const ids = users.filter((user) => user.id !== req.user_id && (0, util_1.canActOn)({ id: req.user_id, rights: req.rights.bitfield }, user, snap)).map((user) => user.id);
    if (ids.length)
        await database_1.User.update({ id: (0, typeorm_1.In)(ids) }, { join_status: action === "approve" ? "approved" : "rejected" });
    if (action === "reject")
        for (const id of ids)
            await (0, util_1.revokeUserSessions)(id, "Account not approved");
    res.json({ updated: ids });
});
exports.default = router;
//# sourceMappingURL=join-requests.js.map