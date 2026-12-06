"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const index_1 = require("../../index");
const router = (0, express_1.Router)({ mergeParams: true });
const loadTarget = (req) => database_1.User.findOneOrFail({
    where: { id: req.params.user_id },
    select: { id: true, rights: true },
});
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "A user's signed-in sessions, most recently used first",
}), async (req, res) => {
    const user = await loadTarget(req);
    await (0, util_1.assertCanViewUser)(req, user.id);
    const sessions = await database_1.Session.find({ where: { user_id: user.id } });
    res.json(sessions
        .map((s) => ({
        id: s.session_id,
        status: s.status,
        client_info: s.client_info ?? {},
        client_status: s.client_status ?? {},
        is_admin_session: s.is_admin_session,
        created_at: s.created_at ?? null,
        last_seen: s.last_seen ?? null,
        last_seen_ip: s.last_seen_ip ?? null,
        last_seen_location: s.last_seen_location ?? null,
        nickname: s.session_nickname ?? null,
    }))
        .sort((a, b) => new Date(b.last_seen ?? b.created_at ?? 0).getTime() - new Date(a.last_seen ?? a.created_at ?? 0).getTime()));
});
router.post("/logout", (0, middlewares_1.route)({
    right: "SUPPORT_USERS",
    spacebarOnly: true,
    requestBody: "AdminSessionsRevokeSchema",
    description: "End some or all of a user's sessions",
    responses: { 204: {} },
}), async (req, res) => {
    const body = (req.body ?? {});
    const user = await loadTarget(req);
    (0, index_1.assertCanManage)(req, user);
    const sessions = await database_1.Session.find({
        where: {
            user_id: user.id,
            ...(body.session_ids ? { session_id: (0, typeorm_1.In)(body.session_ids) } : {}),
        },
        select: { session_id: true },
    });
    for (const session of sessions) {
        await (0, util_2.emitEvent)({
            session_id: session.session_id,
            event: "SB_SESSION_REMOVE",
            origin: "Admin dashboard",
        });
        await database_1.Session.delete({ session_id: session.session_id });
    }
    if (!body.session_ids) {
        const { data } = await database_1.User.findOneOrFail({
            where: { id: user.id },
            select: { id: true, data: true },
        });
        await database_1.User.update({ id: user.id }, { data: { ...data, valid_tokens_since: new Date() } });
    }
    if (sessions.length)
        await (0, util_1.revokeStaleE2eeDevices)(user.id);
    console.log(`[Admin] User ${req.user_id} ended ${sessions.length} session(s) of ${user.id}`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map