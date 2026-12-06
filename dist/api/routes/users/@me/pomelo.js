"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const username = String(req.body?.username ?? "");
    (0, UserFieldCaps_1.assertMaxLength)("username", username, UserFieldCaps_1.UserFieldCaps.username);
    if (!database_1.User.isValidPomeloUsername(username))
        throw (0, util_1.FieldErrors)({
            username: {
                code: "USERNAME_INVALID_CHARACTERS",
                message: "Usernames can only contain letters, numbers, underscores and periods.",
            },
        });
    database_1.User.assertUsernameAllowed(username);
    if (await database_1.User.isUsernameTaken(username, req.user_id))
        throw (0, util_1.FieldErrors)({
            username: {
                code: "USERNAME_ALREADY_TAKEN",
                message: "Username is unavailable. Try adding numbers, letters, underscores _ , or periods.",
            },
        });
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((x) => [x, true])),
    });
    if (!user.global_name && user.discriminator !== "0")
        user.global_name = user.username;
    user.username = username;
    user.discriminator = "0";
    await user.save();
    await (0, util_1.emitEvent)({
        event: "USER_UPDATE",
        user_id: req.user_id,
        data: user,
    });
    await (0, util_1.broadcastUserUpdate)(req.user_id);
    res.json(user.toPrivateUser());
});
exports.default = router;
//# sourceMappingURL=pomelo.js.map