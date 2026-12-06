"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/:member_id", (0, middlewares_1.route)({
    requestBody: "MemberChangeProfileSchema",
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    let { member_id } = req.params;
    const body = req.body;
    if (member_id === "@me")
        member_id = req.user_id;
    const permission = await (0, util_2.getPermission)(req.user_id, guild_id);
    if (req.user_id === member_id) {
        if (body.nick) {
            permission.hasThrow(util_2.Permissions.FLAGS.CHANGE_NICKNAME);
        }
    }
    else {
        if (Object.keys(body).length !== 1 || !body.nick) {
            const rights = await (0, util_2.getRights)(req.user_id);
            rights.hasThrow("MANAGE_USERS");
            await (0, util_1.noteRightsBypass)(req, "MANAGE_USERS", member_id);
        }
        else {
            permission.hasThrow(util_2.Permissions.FLAGS.MANAGE_NICKNAMES);
            await (0, util_1.assertOutranks)(guild_id, req.user_id, member_id);
        }
    }
    const member = await database_1.Member.findOneOrFail({
        where: { id: member_id, guild_id },
        relations: { roles: true, user: true },
    });
    const { maxBio, maxPronouns } = util_2.Config.get().limits.user;
    if (body.bio && body.bio.length > maxBio)
        throw (0, util_2.FieldErrors)({
            bio: { code: "BIO_INVALID", message: `Bio must be less than ${maxBio} in length` },
        });
    if (body.pronouns && body.pronouns.length > maxPronouns)
        throw (0, util_2.FieldErrors)({
            pronouns: {
                code: "PRONOUNS_INVALID",
                message: `Pronouns must be less than ${maxPronouns} in length`,
            },
        });
    if (body.nick !== undefined) {
        (0, IdentityModeration_1.assertIdentityNameAllowed)(body.nick, "nick", { user_id: req.user_id, guild_id: req.params.guild_id });
        Object.assign(member, { nick: body.nick || null });
    }
    if (body.bio !== undefined)
        member.bio = body.bio ?? "";
    if (body.pronouns !== undefined)
        Object.assign(member, { pronouns: body.pronouns || null });
    if (body.theme_colors !== undefined)
        Object.assign(member, { theme_colors: body.theme_colors });
    if (body.banner !== undefined)
        Object.assign(member, {
            banner: body.banner ? await (0, util_2.handleFile)(`/guilds/${guild_id}/users/${member_id}/banners`, body.banner) : null,
        });
    if (body.collectibles_sku_ids !== undefined || body.profile_effect_id !== undefined)
        member.profile_collectibles = await (0, util_1.resolveProfileCollectibles)(member.profile_collectibles, body.collectibles_sku_ids, body.profile_effect_id);
    await member.save();
    await (0, util_2.emitEvent)({
        event: "GUILD_MEMBER_UPDATE",
        guild_id,
        data: {
            ...member.toPublicMember(),
            user: member.user.toPublicUser(),
            roles: member.roles.map((x) => x.id),
        },
    });
    res.json((0, util_1.profileMetadata)(member));
});
exports.default = router;
//# sourceMappingURL=index.js.map