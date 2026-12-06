"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const ACTIVE = "i.revoked_at IS NULL AND (i.expires_at IS NULL OR i.expires_at > :now) AND (i.max_uses = 0 OR i.uses < i.max_uses)";
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Instance invites, newest first, with who made them and how many people joined with each",
    query: {
        state: { type: "string", required: false, values: ["all", "active", "inactive"], description: "Filter by whether the invite still works" },
        q: { type: "string", required: false, description: "An exact code, or text from the note" },
        creator_id: { type: "string", required: false, description: "Only invites made by this user" },
        offset: { type: "number", required: false },
        limit: { type: "number", required: false },
    },
}), async (req, res) => {
    const now = new Date();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const offset = (0, util_2.listOffset)(req.query.offset);
    const state = String(req.query.state ?? "all");
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const query = database_1.InstanceInvite.createQueryBuilder("i").orderBy("i.created_at", "DESC").skip(offset).take(limit);
    if (state === "active")
        query.andWhere(ACTIVE, { now });
    if (state === "inactive")
        query.andWhere(`NOT (${ACTIVE})`, { now });
    if (q)
        query.andWhere(`(i.code = :q OR ${(0, Sql_1.sqlLike)("i.note", ":like")})`, { q, like: `%${q.replace(/[\\%_]/g, "\\$&")}%` });
    if (typeof req.query.creator_id === "string" && /^\d{1,20}$/.test(req.query.creator_id))
        query.andWhere("i.creator_id = :creator", { creator: req.query.creator_id });
    const [invites, total] = await query.getManyAndCount();
    res.json({ invites: await (0, util_2.adminInviteRows)(invites, now), total, offset, limit, invite_only: util_1.Config.get().register.requireInvite });
});
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    requestBody: "AdminInstanceInviteCreateSchema",
    description: "Create a staff invite. It doesn't count against anyone's invites",
}), async (req, res) => {
    const invite = await (0, util_2.createStaffInvite)(req.user_id, req.body);
    res.status(201).json((await (0, util_2.adminInviteRows)([invite]))[0]);
});
exports.default = router;
//# sourceMappingURL=index.js.map