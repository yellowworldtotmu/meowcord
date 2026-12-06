"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    oauth2: ["guilds"],
    responses: {
        200: {
            body: "APIGuildArray",
        },
    },
}), async (req, res) => {
    const withCounts = req.query.with_counts == "true";
    const [members, user] = await Promise.all([
        database_1.Member.find({ relations: { guild: true, roles: true }, where: { id: req.user_id } }),
        database_1.User.findOneOrFail({ where: { id: req.user_id }, select: { id: true, flags: true } }),
    ]);
    const online = withCounts ? await database_1.Guild.countOnlineMembersIn(members.map((x) => x.guild_id)) : undefined;
    res.json(members.map(({ guild, roles, communication_disabled_until }) => ({
        id: guild.id,
        name: guild.name,
        icon: guild.icon ?? null,
        banner: guild.banner ?? null,
        owner: guild.owner_id === req.user_id,
        permissions: util_1.Permissions.finalPermission({
            user: {
                id: req.user_id,
                roles: roles.map((x) => x.id),
                communication_disabled_until: communication_disabled_until ?? null,
                flags: user.flags,
            },
            guild: { id: guild.id, owner_id: guild.owner_id, roles },
        }).bitfield.toString(),
        features: guild.features,
        ...(online && {
            approximate_member_count: guild.member_count ?? 0,
            approximate_presence_count: online.get(guild.id) ?? 0,
        }),
    })));
});
// user send to leave a certain guild
router.delete("/:guild_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { autoJoin } = util_1.Config.get().guild;
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { owner_id: true },
    });
    if (!guild)
        throw new HTTPError_1.HTTPError("Guild doesn't exist", 404);
    if (!(await database_1.Member.existsBy({ id: req.user_id, guild_id }))) {
        if (!req.body?.lurking)
            throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
        await (0, util_1.emitEvent)({
            event: "GUILD_DELETE",
            data: { id: guild_id },
            user_id: req.user_id,
        });
        return res.sendStatus(204);
    }
    if (guild.owner_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't leave your own guild", 400);
    if (autoJoin.enabled && autoJoin.guilds.includes(guild_id) && !autoJoin.canLeave) {
        throw new HTTPError_1.HTTPError("You can't leave instance auto join guilds", 400);
    }
    await database_1.Member.removeFromGuild(req.user_id, guild_id);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=guilds.js.map