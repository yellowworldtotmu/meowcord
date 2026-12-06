"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const view_backup_codes_challenge_1 = require("../../../auth/verify/view-backup-codes-challenge");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "BackupCodeArray",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { key, nonce, regenerate } = req.body;
    const decoded = (0, util_1.readTicket)(nonce, "backup_codes");
    if (!decoded || decoded.uid !== req.user_id || !!decoded.regenerate !== !!regenerate)
        throw new util_1.ResponseError(400, { message: "Invalid nonce", code: 60011 });
    if (!(await (0, util_1.guardedMfaAttempt)(nonce, async () => !!decoded.kh && typeof key === "string" && !!decoded.uid && (0, view_backup_codes_challenge_1.hashKey)(key, decoded.uid) === decoded.kh)))
        throw new util_1.ResponseError(400, { message: "Invalid verification key", code: 60011 });
    const codes = regenerate ? await (0, util_1.freshBackupCodes)(req.user_id) : await database_1.BackupCode.find({ where: { user: { id: req.user_id }, expired: false } });
    res.json({ backup_codes: (0, util_1.serializeBackupCodes)(req.user_id, codes) });
});
exports.default = router;
//# sourceMappingURL=codes-verification.js.map