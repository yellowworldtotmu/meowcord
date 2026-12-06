"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const checkPassword = async (user_id, password) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: { id: true, data: true },
    });
    if (user.data?.hash && !(typeof password === "string" && (await bcrypt_1.default.compare(password, user.data.hash))))
        throw (0, util_1.passwordMismatch)();
};
router.post("/", (0, middlewares_1.route)({ responses: { 204: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { phone, phone_token, password } = req.body;
    if (phone !== undefined) {
        util_1.PhoneVerification.send(util_1.PhoneVerification.normalize(phone), req.user_id);
        return res.sendStatus(204);
    }
    const verified = util_1.PhoneVerification.readToken(phone_token, req.user_id);
    if (!verified)
        throw (0, util_2.FieldErrors)({
            phone_token: { code: "PHONE_TOKEN_INVALID", message: "Invalid phone verification token" },
        });
    await checkPassword(req.user_id, password);
    const previous = await database_1.User.find({
        where: { phone: verified, id: (0, typeorm_1.Not)(req.user_id) },
        select: { id: true },
    });
    await database_1.User.update({ id: req.user_id }, { phone: verified });
    for (const other of previous) {
        await database_1.User.update({ id: other.id }, { phone: null });
        await (0, util_1.setSmsFlag)(other.id, false);
        await (0, util_1.emitUserUpdate)(other.id);
    }
    await (0, util_1.emitUserUpdate)(req.user_id);
    res.sendStatus(204);
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    await checkPassword(req.user_id, req.body?.password);
    await database_1.User.update({ id: req.user_id }, { phone: null });
    await (0, util_1.setSmsFlag)(req.user_id, false);
    await (0, util_1.emitUserUpdate)(req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=phone.js.map