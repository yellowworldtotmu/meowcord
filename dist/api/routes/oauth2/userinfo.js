"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "Get standard OAuth2 user info",
    oauth2: ["openid", "identify"],
    responses: {
        200: {
            body: "OAuth2UserInfoResponse",
        },
    },
}), async (req, res) => {
    const emailScope = !req.oauth2 || req.oauth2.scopes.includes("email");
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, avatar: true, email: true, verified: true },
        relations: { settings: true },
    });
    const cdn = util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
    res.json({
        sub: user.id,
        email: emailScope ? (user.email ?? null) : null,
        email_verified: emailScope ? !!user.verified : false,
        preferred_username: user.username,
        nickname: user.username,
        picture: user.avatar ? `${cdn}/avatars/${user.id}/${user.avatar}.png` : `${cdn}/embed/avatars/${Number((BigInt(user.id) >> 22n) % 6n)}.png`,
        locale: user.settings?.locale ?? "en-US",
    });
});
exports.default = router;
//# sourceMappingURL=userinfo.js.map