"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashKey = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const hashKey = (key, user_id) => {
    const secret = node_crypto_1.default.hkdfSync("sha256", util_2.JwtKeypairManager.keypair.privateKey.export({ format: "der", type: "pkcs8" }), user_id, "backup-codes-challenge", 32);
    return node_crypto_1.default.createHmac("sha256", Buffer.from(secret)).update(key.trim().toLowerCase()).digest("base64url");
};
exports.hashKey = hashKey;
router.post("/", (0, middlewares_1.route)({
    responses: {
        200: { body: "BackupCodesChallengeResponse" },
        400: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { password } = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, email: true, data: true },
    });
    if (typeof password !== "string" || !password || password.length > 72 || !(await bcrypt_1.default.compare(password, user.data.hash || "")))
        throw (0, util_2.FieldErrors)({
            password: {
                message: req.t("auth:login.INVALID_PASSWORD"),
                code: "INVALID_PASSWORD",
            },
        });
    const key = node_crypto_1.default.randomBytes(4).toString("hex");
    const kh = (0, exports.hashKey)(key, user.id);
    if (!util_2.Email.transporter || !user.email)
        console.log(`[Email] Skipped backup codes verification delivery for user ${user.id}: email delivery is unavailable`);
    else {
        const { instanceName } = util_2.Config.get().general;
        await util_2.Email.transporter.sendMail({
            from: util_2.Config.get().email.senderAddress || util_2.Config.get().general.correspondenceEmail || "noreply@localhost",
            to: user.email,
            subject: `Your ${instanceName} backup codes verification key`,
            text: `Hey ${user.username},\n\nUse this key to view or regenerate your backup codes: ${key}\n\nThis key expires in 30 minutes.`,
            html: `<p>Hey ${(0, util_2.escapeHtml)(user.username)},</p><p>Use this key to view or regenerate your backup codes:</p><p style="font-size:24px;font-weight:bold;letter-spacing:2px">${key}</p><p>This key expires in 30 minutes.</p>`,
        });
    }
    res.json({
        nonce: (0, util_1.signTicket)({ typ: "backup_codes", uid: user.id, kh, regenerate: false, n: node_crypto_1.default.randomUUID() }, 1800),
        regenerate_nonce: (0, util_1.signTicket)({ typ: "backup_codes", uid: user.id, kh, regenerate: true, n: node_crypto_1.default.randomUUID() }, 1800),
    });
});
exports.default = router;
//# sourceMappingURL=view-backup-codes-challenge.js.map