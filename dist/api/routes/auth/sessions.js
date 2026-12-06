"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GetSessionsResponse",
        },
    },
}), async (req, res) => {
    const { extended = false } = req.query;
    const sessions = (await database_1.Session.find({
        where: { user_id: req.user_id, is_admin_session: false },
    }));
    res.json({
        user_sessions: sessions.map((session) => (extended ? session.getExtendedDeviceInfo() : session.getDiscordDeviceInfo())),
    });
});
router.post("/logout", (0, middlewares_1.route)({
    requestBody: "SessionsLogoutSchema",
    responses: {
        204: {},
    },
}), async (req, res) => {
    const body = req.body;
    let sessions = [];
    if ("session_ids" in body) {
        sessions = (await database_1.Session.find({
            where: { user_id: req.user_id, session_id: (0, typeorm_1.In)(body.session_ids) },
        }));
    }
    if ("session_id_hashes" in body) {
        const allSessions = (await database_1.Session.find({ where: { user_id: req.user_id } }));
        const hashSet = new Set(body.session_id_hashes);
        const matchingSessions = allSessions.filter((session) => {
            const hash = (0, node_crypto_1.createHash)("sha256").update(session.session_id).digest("hex");
            return hashSet.has(hash);
        });
        sessions.push(...matchingSessions);
    }
    for (const session of sessions) {
        await (0, util_2.emitEvent)({
            session_id: session.session_id,
            event: "SB_SESSION_REMOVE",
            origin: "Sessions logout",
        });
        await database_1.Session.delete({ session_id: session.session_id });
    }
    if (sessions.length)
        await (0, util_1.revokeStaleE2eeDevices)(req.user_id);
    res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=sessions.js.map