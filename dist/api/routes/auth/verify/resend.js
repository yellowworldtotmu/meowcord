"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        500: {
            body: "APIErrorResponse",
        },
    },
    allowUnverified: true,
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, username: true, discriminator: true, email: true, verified: true },
    });
    if (!user.email) {
        // TODO: whats the proper error response for this?
        throw new HTTPError_1.HTTPError("User does not have an email address", 400);
    }
    if (user.verified) {
        throw new HTTPError_1.HTTPError("Email is already verified", 400);
    }
    await util_1.Email.sendVerifyEmail(user, user.email)
        .then(() => res.sendStatus(204))
        .catch((e) => {
        console.error(`Failed to send verification email to ${user.tag}: ${e}`);
        throw new HTTPError_1.HTTPError("Failed to send verification email", 500);
    });
});
exports.default = router;
//# sourceMappingURL=resend.js.map