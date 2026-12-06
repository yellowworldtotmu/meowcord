"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({ responses: { 204: {} } }), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, email: true },
    });
    const code = util_1.EmailChange.createCode(req.user_id);
    if (!util_2.Email.transporter || !user.email) {
        console.log(`[Email] Skipped email change verification delivery for user ${user.id}: email delivery is unavailable`);
        return res.sendStatus(204);
    }
    const text = `Your ${util_2.Config.get().general.instanceName} verification code is ${code}. It expires in 10 minutes.`;
    await util_2.Email.transporter.sendMail({
        from: util_2.Config.get().email.senderAddress || util_2.Config.get().general.correspondenceEmail || "noreply@localhost",
        to: user.email,
        subject: `Your verification code is ${code}`,
        text,
        html: `<p>${text}</p>`,
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map