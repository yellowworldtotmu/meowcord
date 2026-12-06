"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
    },
    allowUnverified: true,
}), async (req, res) => {
    const { provider, token } = req.body;
    if (typeof provider === "string" && typeof token === "string" && provider && token && provider.length <= 32 && token.length <= 4096) {
        const endpoint = (() => {
            try {
                return String(JSON.parse(token).endpoint ?? token);
            }
            catch {
                return token;
            }
        })();
        await database_1.PushDevice.delete({
            user_id: req.user_id,
            provider: provider.toLowerCase(),
            token: endpoint,
        });
    }
    const session_id = req.session?.session_id;
    if (req.session)
        await database_1.Session.remove(req.session);
    res.status(204).send();
    if (!session_id)
        return;
    await (0, util_2.emitEvent)({
        session_id,
        event: "SB_SESSION_REMOVE",
        origin: "Self logout",
    });
    await (0, util_1.revokeStaleE2eeDevices)(req.user_id);
});
exports.default = router;
//# sourceMappingURL=logout.js.map