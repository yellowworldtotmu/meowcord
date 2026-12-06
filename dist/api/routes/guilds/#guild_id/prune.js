"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const pruneDays = (value) => {
    const days = Number.parseInt(String(value ?? 7), 10);
    return Number.isNaN(days) ? 7 : Math.min(30, Math.max(1, days));
};
//Returns all inactive members, respecting role hierarchy
const inactiveMembers = async (guild_id, user_id, days, roles = []) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    //Snowflake should have `generateFromTime` method? Or similar?
    const minId = BigInt(date.valueOf() - util_1.Snowflake.EPOCH) << BigInt(22);
    /**
    idea: ability to customise the cutoff variable
    possible candidates: public read receipt, last presence, last VC leave
    **/
    let members = await database_1.Member.find({
        where: [
            {
                guild_id,
                last_message_id: (0, typeorm_1.LessThan)(minId.toString()),
            },
            {
                guild_id,
                last_message_id: (0, typeorm_1.IsNull)(),
            },
        ],
        relations: { roles: true },
    });
    if (!members.length)
        return [];
    members = members.filter((member) => new Date(member.joined_at) < date && member.roles.every((role) => role.id === guild_id || roles.includes(role.id)));
    const me = await database_1.Member.findOneOrFail({
        where: { id: user_id, guild_id },
        relations: { roles: true },
    });
    const myHighestRole = Math.max(...(me.roles?.map((x) => x.position) || []));
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    members = members.filter((member) => member.id !== guild.owner_id && //can't kick owner
        (me.id === guild.owner_id || member.roles.every((role) => role.position < myHighestRole)));
    return members;
};
router.get("/", (0, middlewares_1.route)({
    permission: "KICK_MEMBERS",
    responses: {
        "200": {
            body: "GuildPruneResponse",
        },
    },
}), async (req, res) => {
    const days = pruneDays(req.query.days);
    let roles = req.query.include_roles ?? [];
    if (typeof roles === "string")
        roles = roles.split(",");
    const members = await inactiveMembers(req.params.guild_id, req.user_id, days, roles);
    res.send({ pruned: members.length });
});
router.get("/v2", (0, middlewares_1.route)({
    permission: "KICK_MEMBERS",
    responses: {
        204: {},
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const days = pruneDays(req.query.days);
    const include_roles = [req.query.include_roles ?? []]
        .flat()
        .flatMap((role) => String(role).split(","))
        .filter(Boolean);
    const members = await inactiveMembers(guild_id, req.user_id, days, include_roles);
    await (0, util_1.emitEvent)({
        event: "GUILD_PRUNE_UPDATE",
        user_id: req.user_id,
        data: {
            guild_id,
            prune: { is_preview: true, is_finished: true, days, prune_count: members.length, include_roles },
        },
    });
    res.sendStatus(204);
});
router.post("/", (0, middlewares_1.route)({
    permission: "KICK_MEMBERS",
    right: "KICK_BAN_MEMBERS",
    responses: {
        200: {
            body: "GuildPurgeResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const days = pruneDays(req.body.days ?? req.query.days);
    let roles = req.body.include_roles ?? req.query.include_roles ?? [];
    if (typeof roles === "string")
        roles = roles.split(",");
    const { guild_id } = req.params;
    const members = await inactiveMembers(guild_id, req.user_id, days, roles);
    await Promise.all(members.map((x) => database_1.Member.removeFromGuild(x.id, guild_id)));
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_PRUNE,
        options: { delete_member_days: String(days), members_removed: String(members.length) },
        reason: req.headers["x-audit-log-reason"],
    });
    res.send({ pruned: req.body.compute_prune_count === false ? null : members.length });
});
exports.default = router;
//# sourceMappingURL=prune.js.map