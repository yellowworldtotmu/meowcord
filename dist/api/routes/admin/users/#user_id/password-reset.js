"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "SUPPORT_USERS",
    spacebarOnly: true,
    requestBody: "AdminPasswordResetSchema",
    description: "Make a one hour password reset link for a user, optionally emailing it and signing them out everywhere",
}), async (req, res) => {
    const body = (req.body ?? {});
    const user = await database_1.User.findOneOrFail({
        where: { id: req.params.user_id },
        select: {
            id: true,
            username: true,
            discriminator: true,
            email: true,
            rights: true,
            bot: true,
            data: true,
            federated_instance: true,
        },
    });
    await (0, index_1.assertCanTakeOver)(req, user);
    (0, federatedAdmin_1.assertShadowUserEditable)(user, ["the password"]);
    const link = await util_2.Email.generateLink(util_2.MailTypes.resetPassword, user.id);
    const emailed = !!(body.send_email && user.email && util_2.Email.transporter);
    if (emailed)
        await util_2.Email.sendResetPassword(user, user.email);
    if (body.revoke_sessions) {
        await database_1.User.update({ id: user.id }, { data: { ...user.data, valid_tokens_since: new Date() } });
        await (0, util_1.revokeSessions)(user.id);
    }
    console.log(`[Admin] User ${req.user_id} made a password reset link for ${user.id}`);
    res.json({
        link,
        expires_in: 3600,
        emailed,
        email_available: !!(user.email && util_2.Email.transporter),
    });
});
exports.default = router;
//# sourceMappingURL=password-reset.js.map