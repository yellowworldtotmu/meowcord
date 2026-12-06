"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "WhoAmIResponse",
        },
    },
    spacebarOnly: true,
}), 
/*
        interface Request {
        user_id: string;
        user_bot: boolean;
        tokenData: UserTokenData;
        token: { id: string; iat: number; ver?: number; did?: string };
        user: User;
        session?: Session;
        rights: Rights;
        fingerprint?: string;
    }
 */
async (req, res) => {
    res.json({
        id: req.user_id,
        device_id: req.session?.session_id ?? null,
        flags: req.user?.flags ?? 0,
        rights: req.user?.rights ?? 0,
        logged_in_since: new Date(req.token.iat).toISOString(),
    });
});
exports.default = router;
//# sourceMappingURL=whoami.js.map