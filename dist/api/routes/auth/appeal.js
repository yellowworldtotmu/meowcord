"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "AutomodAppealSchema",
    authentication: "never",
    spacebarOnly: true,
    description: "For an account that can't sign in because it is suspended, held for review or disabled. With the account's login and password it returns why, and with `message` it sends one appeal for the current restriction to the moderators' queue.",
}), async (req, res) => {
    const { login, password, message, ticket, method, code, appeal_ticket } = req.body;
    const invalid = () => (0, util_2.FieldErrors)({
        login: { message: req.t("auth:login.INVALID_LOGIN"), code: "INVALID_LOGIN" },
        password: { message: req.t("auth:login.INVALID_LOGIN"), code: "INVALID_LOGIN" },
    });
    const user = await database_1.User.findOne({
        where: database_1.User.loginWhere(login),
        select: {
            id: true,
            data: true,
            username: true,
            join_status: true,
            suspended_until: true,
            disabled: true,
            flags: true,
            account_standing: true,
            federated_instance: true,
            mfa_enabled: true,
            totp_secret: true,
        },
    });
    if (!user || user.federated_instance)
        throw invalid();
    await (0, util_1.assertLoginNotLocked)(user.id, req.ip);
    if (!(await bcrypt_1.default.compare(password, user.data.hash || ""))) {
        await (0, util_1.recordFailedLogin)(user.id, req.ip);
        throw invalid();
    }
    await (0, util_1.clearFailedLogins)(user.id, req.ip);
    if ((0, util_1.readTicket)(appeal_ticket, "appeal")?.uid !== user.id) {
        if (ticket) {
            const mfaTicket = (0, util_1.readTicket)(ticket, "login");
            if (!mfaTicket?.uid || mfaTicket.appeal !== user.id)
                throw (0, util_1.MfaInvalidTicket)();
            if (!(await (0, util_1.guardedMfaAttempt)(ticket, () => (0, util_1.verifyMfaMethod)(user.id, method ?? "totp", code, mfaTicket))))
                throw (0, util_1.MfaInvalidCode)();
        }
        else {
            const mfa = await (0, util_1.loginMfaResponse)(req, user, { appeal: user.id });
            if (mfa)
                return res.json({ mfa: true, ticket: mfa.ticket, totp: mfa.totp, backup: mfa.backup, webauthn: mfa.webauthn });
        }
    }
    const verified = { appeal_ticket: (0, util_1.signTicket)({ typ: "appeal", uid: user.id }, 30 * 60) };
    const text = message?.trim();
    if (message !== undefined && !text)
        throw (0, util_2.FieldErrors)({ message: { code: "BASE_TYPE_REQUIRED", message: "Write a message for the moderators." } });
    if (!text)
        return res.json({ ...(0, util_1.publicAppealState)(await (0, util_1.appealState)(user)), ...verified });
    const { state, created } = await (0, util_1.submitAppeal)(user, text);
    if (state.restricted && !created && state.appeal && state.appeal.message !== text.slice(0, util_1.APPEAL_MESSAGE_LIMIT))
        throw (0, util_2.FieldErrors)({ message: { code: "APPEAL_ALREADY_SENT", message: "You already sent an appeal for this. A moderator will look at it." } });
    res.status(created ? 201 : 200).json({ ...(0, util_1.publicAppealState)(state), ...verified });
});
exports.default = router;
//# sourceMappingURL=appeal.js.map