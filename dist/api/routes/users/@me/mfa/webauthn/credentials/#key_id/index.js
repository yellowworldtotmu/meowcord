"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
const findKey = async (req) => {
    const key = await database_1.SecurityKey.findOne({
        where: { id: req.params.key_id, user_id: req.user_id },
    });
    if (!key)
        throw new util_1.ResponseError(404, { message: "Unknown authenticator", code: 10066 });
    return key;
};
router.patch("/", (0, middlewares_1.route)({}), async (req, res) => {
    const key = await findKey(req);
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 32)
        throw new util_1.ResponseError(400, {
            message: "Invalid Form Body",
            code: 50035,
            errors: {
                name: {
                    _errors: [{ code: "BASE_TYPE_BAD_LENGTH", message: "Must be between 1 and 32 in length." }],
                },
            },
        });
    key.name = name;
    await key.save();
    await (0, util_1.emitUserEvent)(req.user_id, "AUTHENTICATOR_UPDATE", (0, index_1.serializeAuthenticator)(key));
    res.json((0, index_1.serializeAuthenticator)(key));
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {} } }), async (req, res) => {
    const key = await findKey(req);
    await (0, util_1.requireMfa)(req);
    await key.remove();
    const keys = await database_1.SecurityKey.count({ where: { user_id: req.user_id } });
    if (!keys) {
        const user = await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: { id: true, totp_secret: true },
        });
        await database_1.User.update({ id: req.user_id }, { webauthn_enabled: false, mfa_enabled: !!user.totp_secret });
        if (!user.totp_secret)
            await database_1.BackupCode.update({ user: { id: req.user_id } }, { expired: true });
    }
    await (0, util_1.emitUserUpdate)(req.user_id);
    await (0, util_1.emitUserEvent)(req.user_id, "AUTHENTICATOR_DELETE", {
        ...(0, index_1.serializeAuthenticator)(key),
        id: req.params.key_id,
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map