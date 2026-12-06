"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeAuthenticator = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const serializeAuthenticator = (key) => ({
    id: key.id,
    type: 1,
    name: key.name,
    last_used: null,
    cred_id: Buffer.from(key.key_id, "base64").toString("base64url"),
});
exports.serializeAuthenticator = serializeAuthenticator;
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const keys = await database_1.SecurityKey.find({ where: { user_id: req.user_id } });
    res.json(keys.map(exports.serializeAuthenticator));
});
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { name, ticket, credential, password } = req.body;
    if (!ticket || !credential) {
        await (0, util_1.requireMfa)(req, { password });
        const user = await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: { id: true, username: true },
        });
        const origin = (0, util_1.requestOrigin)(req);
        const { challenge, options } = await (0, util_1.creationOptions)(origin, user);
        return res.json({
            ticket: (0, util_1.signTicket)({ typ: "webauthn_create", uid: req.user_id, ch: challenge, origin }),
            challenge: options,
        });
    }
    const decoded = (0, util_1.readTicket)(ticket, "webauthn_create");
    if (!decoded?.ch || !decoded.origin || decoded.uid !== req.user_id)
        throw (0, util_1.MfaInvalidTicket)();
    const trimmed = (name ?? "").trim();
    if (!trimmed || trimmed.length > 32)
        throw new util_1.ResponseError(400, {
            message: "Invalid Form Body",
            code: 50035,
            errors: {
                name: {
                    _errors: [{ code: "BASE_TYPE_BAD_LENGTH", message: "Must be between 1 and 32 in length." }],
                },
            },
        });
    const attestation = (0, util_1.verifyAttestation)(credential, decoded.ch, decoded.origin);
    if (!attestation)
        throw new util_1.ResponseError(400, { message: "Invalid security key", code: 50035 });
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, mfa_enabled: true },
    });
    const firstAuthenticator = !user.mfa_enabled;
    const key = database_1.SecurityKey.create({ ...attestation, name: trimmed, user_id: req.user_id });
    await key.save();
    await database_1.User.update({ id: req.user_id }, { webauthn_enabled: true, mfa_enabled: true });
    if (firstAuthenticator)
        await (0, util_1.revokeSessions)(req.user_id, req.session?.session_id);
    const existing = firstAuthenticator ? [] : await database_1.BackupCode.find({ where: { user: { id: req.user_id }, expired: false } });
    const backup_codes = (0, util_1.serializeBackupCodes)(req.user_id, existing.length ? existing : await (0, util_1.freshBackupCodes)(req.user_id));
    await (0, util_1.emitUserUpdate)(req.user_id);
    await (0, util_1.emitUserEvent)(req.user_id, "AUTHENTICATOR_CREATE", (0, exports.serializeAuthenticator)(key));
    res.json({ ...(0, exports.serializeAuthenticator)(key), backup_codes });
});
exports.default = router;
//# sourceMappingURL=index.js.map