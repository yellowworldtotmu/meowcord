"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Get available avatar decorations",
    requestBody: "UpdateAvatarDecorationSchema",
    responses: {
        200: {
            body: "PublicAvatarDecorationListResponse",
        },
    },
}), async (req, res) => {
    const changes = req.body;
    const deco = await database_1.AvatarDecoration.findOneOrFail({ where: { id: req.params.id } });
    if (deco.uploader_id !== req.user_id)
        throw new util_1.ApiError("You do not have permission to update this avatar decoration", 0, 403);
    if (changes.public !== undefined)
        deco.public = changes.public;
    if (changes.allowed_user_ids) {
        if (changes.allowed_user_ids.add)
            deco.allowed_user_ids.push(...changes.allowed_user_ids.add);
        if (changes.allowed_user_ids.remove)
            deco.allowed_user_ids = deco.allowed_user_ids.filter((x) => !changes.allowed_user_ids.remove.includes(x));
    }
    if (changes.allowed_guild_ids) {
        if (changes.allowed_guild_ids.add)
            deco.allowed_user_ids.push(...changes.allowed_guild_ids.add);
        if (changes.allowed_guild_ids.remove)
            deco.allowed_user_ids = deco.allowed_user_ids.filter((x) => !changes.allowed_guild_ids.remove.includes(x));
    }
    if (changes.allowed_role_ids) {
        if (changes.allowed_role_ids.add)
            deco.allowed_user_ids.push(...changes.allowed_role_ids.add);
        if (changes.allowed_role_ids.remove)
            deco.allowed_user_ids = deco.allowed_user_ids.filter((x) => !changes.allowed_role_ids.remove.includes(x));
    }
    // TODO: remove avatar from users that no longer have access to them
    res.json(deco.toPublicAvatarDecoration());
});
exports.default = router;
//# sourceMappingURL=index.js.map