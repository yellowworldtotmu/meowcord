"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
// nobody can sign in as the official account, so its profile picture is set from here
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminOfficialAccountUpdateSchema",
    description: "Change the profile picture of the official account announcements come from",
}), async (req, res) => {
    const body = req.body;
    const official = await (0, util_2.getSystemAccount)("official");
    if (body.avatar !== undefined) {
        const avatar = body.avatar ? await (0, util_1.handleFile)(`/avatars/${official.id}`, body.avatar) : null;
        if (body.avatar && !avatar)
            throw new HTTPError_1.HTTPError("avatar must be a data: URI image", 400);
        // null puts the default picture back
        await database_1.User.update({ id: official.id }, { avatar: avatar });
    }
    const updated = await database_1.User.findOneOrFail({
        where: { id: official.id },
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((key) => [key, true])),
    });
    await (0, util_1.emitEvent)({
        event: "USER_UPDATE",
        user_id: official.id,
        data: updated,
    });
    res.json((0, util_2.serializeOfficial)(updated));
});
exports.default = router;
//# sourceMappingURL=official.js.map