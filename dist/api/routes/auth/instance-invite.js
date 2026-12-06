"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "Whether signing up needs an instance invite, and whether the given code can be used to sign up",
    query: { code: { type: "string", required: false, description: "Instance invite code" } },
}), async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code.trim() : "";
    const found = (0, util_1.isInviteCode)(code) ? await (0, util_1.findUsableInvite)(code) : null;
    res.setHeader("Cache-Control", "no-store");
    res.json({
        invite_only: util_2.Config.get().register.requireInvite,
        code: (0, util_1.isInviteCode)(code) ? code : null,
        valid: !!found,
        inviter: found?.creator && !found.invite.staff ? { username: found.creator.username, global_name: found.creator.global_name ?? null } : null,
    });
});
exports.default = router;
//# sourceMappingURL=instance-invite.js.map