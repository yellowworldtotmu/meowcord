"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Which two-factor methods a user has set up",
}), async (req, res) => {
    await (0, util_1.assertCanViewUser)(req, req.params.user_id);
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: { id: true, mfa_enabled: true, totp_secret: true, flags: true },
    });
    const [securityKeys, backupCodes] = await Promise.all([
        database_1.SecurityKey.count({ where: { user_id: user.id } }),
        database_1.BackupCode.count({ where: { user: { id: user.id }, expired: false, consumed: false } }),
    ]);
    res.json({
        mfa_enabled: user.mfa_enabled,
        totp: !!user.totp_secret,
        security_keys: securityKeys,
        backup_codes: backupCodes,
    });
});
router.delete("/", (0, middlewares_1.route)({
    right: "SUPPORT_USERS",
    spacebarOnly: true,
    description: "Turn off two-factor for a user: removes their authenticator app, security keys, SMS and backup codes",
    responses: { 204: {} },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: { id: true, rights: true, federated_instance: true },
    });
    await (0, index_1.assertCanTakeOver)(req, user);
    (0, federatedAdmin_1.assertShadowUserEditable)(user, ["two-factor"]);
    await database_1.SecurityKey.delete({ user_id: user.id });
    await database_1.BackupCode.update({ user: { id: user.id } }, { expired: true });
    await database_1.User.update({ id: user.id }, { mfa_enabled: false, totp_secret: "", webauthn_enabled: false });
    await (0, util_1.setSmsFlag)(user.id, false);
    await (0, util_1.emitUserUpdate)(user.id);
    console.log(`[Admin] User ${req.user_id} reset two-factor for ${user.id}`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=mfa.js.map