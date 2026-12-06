"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.passwordlessStart = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const passwordlessStart = (mediation) => (req, res) => {
    const origin = (0, util_1.requestOrigin)(req);
    const { challenge, options } = (0, util_1.assertionOptions)(origin, [], "required", mediation);
    res.json({
        challenge: options,
        ticket: (0, util_1.signTicket)({ typ: "passwordless", ch: challenge, origin }),
    });
};
exports.passwordlessStart = passwordlessStart;
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), (0, exports.passwordlessStart)("conditional"));
exports.default = router;
//# sourceMappingURL=start.js.map