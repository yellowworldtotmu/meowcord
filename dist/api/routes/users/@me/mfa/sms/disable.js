"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, data: true },
    });
    const { password } = req.body;
    if (!user.data?.hash)
        await (0, util_1.requireMfa)(req);
    else if (!(typeof password === "string" && (await bcrypt_1.default.compare(password, user.data.hash))))
        throw (0, util_1.passwordMismatch)();
    if (await (0, util_1.setSmsFlag)(req.user_id, false))
        await (0, util_1.emitUserUpdate)(req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=disable.js.map