"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), async (req, res) => {
    const { authenticator_type } = req.params;
    const { code, ticket } = req.body;
    const decoded = (0, util_1.readTicket)(ticket, "login");
    if (!decoded?.uid)
        throw (0, util_1.MfaInvalidTicket)();
    if (authenticator_type === "password")
        throw (0, util_1.MfaInvalidCode)();
    if (!(await (0, util_1.guardedMfaAttempt)(ticket, () => (0, util_1.verifyMfaMethod)(decoded.uid, authenticator_type, code, decoded))))
        throw (0, util_1.MfaInvalidCode)();
    const user = await database_1.User.findOneOrFail({
        where: { id: decoded.uid },
        select: { id: true, disabled: true, deleted: true, flags: true },
        relations: { settings: true },
    });
    if (user.disabled && (0, util_1.isStaffDisabled)(user.flags))
        throw (0, util_1.MfaInvalidTicket)();
    if (decoded.undelete && (user.disabled || user.deleted))
        await database_1.User.update({ id: user.id }, { disabled: false, deleted: false });
    res.json({
        user_id: user.id,
        token: await (0, util_2.generateToken)(user.id),
        user_settings: { locale: user.settings?.locale, theme: user.settings?.theme },
    });
});
exports.default = router;
//# sourceMappingURL=#authenticator_type.js.map