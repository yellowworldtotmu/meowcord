"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: This route is replaced with users/@me/mfa/codes-verification in newer clients
router.post("/", (0, middlewares_1.route)({
    requestBody: "MfaCodesSchema",
    deprecated: true,
    description: "This route is replaced with users/@me/mfa/codes-verification in newer clients",
    responses: {
        200: {
            body: "BackupCodeArray",
        },
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { password, regenerate } = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { data: true },
    });
    if (!(await bcrypt_1.default.compare(password, user.data.hash || ""))) {
        throw (0, util_2.FieldErrors)({
            password: {
                message: req.t("auth:login.INVALID_PASSWORD"),
                code: "INVALID_PASSWORD",
            },
        });
    }
    await (0, util_1.requireMfa)(req);
    let codes;
    if (regenerate) {
        await database_1.BackupCode.update({ user: { id: req.user_id } }, { expired: true });
        codes = (0, database_1.generateMfaBackupCodes)(req.user_id);
        await Promise.all(codes.map((x) => x.save()));
    }
    else {
        codes = await database_1.BackupCode.find({
            where: {
                user: {
                    id: req.user_id,
                },
                expired: false,
            },
        });
    }
    return res.json({
        backup_codes: codes.map((x) => ({ ...x, expired: undefined })),
    });
});
exports.default = router;
//# sourceMappingURL=codes.js.map