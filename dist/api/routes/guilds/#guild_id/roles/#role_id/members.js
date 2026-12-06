"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const memberRoleAuthorization_1 = require("@spacebar/api/util/utility/memberRoleAuthorization");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({ permission: "MANAGE_ROLES" }), async (req, res) => {
    const { guild_id, role_id } = req.params;
    const requested = req.body?.member_ids;
    if (!Array.isArray(requested) || requested.length > 30 || requested.some((id) => typeof id !== "string" || !/^[0-9]{1,20}$/.test(id))) {
        throw util_1.DiscordApiErrors.INVALID_FORM_BODY;
    }
    const member_ids = [...new Set(requested)];
    if (role_id == guild_id)
        throw util_1.DiscordApiErrors.INVALID_ROLE;
    await (0, memberRoleAuthorization_1.authorizeMemberRoleChanges)(req.user_id, guild_id, [], [role_id]);
    const members = member_ids.length ? await database_1.Member.find({ where: { guild_id, id: (0, typeorm_1.In)(member_ids) }, relations: { roles: true } }) : [];
    const add = members.filter((member) => !member.roles.some((role) => role.id === role_id));
    for (const member of add)
        await database_1.Member.addRole(member.id, guild_id, role_id);
    const updated = members.length
        ? await database_1.Member.find({
            where: { guild_id, id: (0, typeorm_1.In)(members.map((m) => m.id)) },
            relations: { roles: true, user: true },
        })
        : [];
    res.json(Object.fromEntries(updated.map((m) => [
        m.id,
        {
            ...m.toPublicMember(),
            user: m.user.toPublicUser(),
            roles: m.roles.map((x) => x.id).filter((id) => id !== guild_id),
        },
    ])));
});
exports.default = router;
//# sourceMappingURL=members.js.map