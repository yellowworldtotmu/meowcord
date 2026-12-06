"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, mfa_enabled: true, totp_secret: true, phone: true },
    });
    if (!user.mfa_enabled || !user.totp_secret)
        throw new util_1.ResponseError(400, { message: "Two factor is not enabled.", code: 60002 });
    if (!user.phone)
        throw new util_1.ResponseError(400, {
            message: "You need to verify your phone number before you can enable SMS authentication.",
            code: 70006,
        });
    await (0, util_1.requireMfa)(req, { password: req.body?.password });
    if (await (0, util_1.setSmsFlag)(req.user_id, true))
        await (0, util_1.emitUserUpdate)(req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=enable.js.map