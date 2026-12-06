"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const InviteRegex = /\W/g;
router.get("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "GuildVanityUrlResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    if (!guild.features.includes("ALIASABLE_NAMES")) {
        const invite = await database_1.Invite.findOne({
            where: { guild_id: guild_id, vanity_url: true },
        });
        if (!invite)
            return res.json({ code: null });
        return res.json({ code: invite.code, uses: invite.uses });
    }
    else {
        const invite = await database_1.Invite.find({
            where: { guild_id: guild_id, vanity_url: true },
        });
        if (!invite || invite.length == 0)
            return res.json({ code: null });
        return res.json(invite.map((x) => ({ code: x.code, uses: x.uses })));
    }
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "VanityUrlSchema",
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "GuildVanityUrlCreateResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const code = body.code?.replace(InviteRegex, "").toLowerCase() || null;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    if (!guild.features.includes("VANITY_URL"))
        throw new HTTPError_1.HTTPError("Your guild doesn't support vanity urls");
    if (code && (code.length < 2 || code.length > 32))
        throw new HTTPError_1.HTTPError("Vanity URL must be between 2 and 32 characters", 400);
    const taken = () => new HTTPError_1.HTTPError("Vanity URL is already taken", 400);
    const holder = code ? await database_1.Invite.findOne({ where: { code }, select: { code: true, guild_id: true, vanity_url: true } }) : null;
    if (holder && !(holder.vanity_url && holder.guild_id === guild_id))
        throw taken();
    const channel_id = code
        ? (guild.rules_channel_id ??
            guild.system_channel_id ??
            (await database_1.Channel.findOneOrFail({
                where: { guild_id, type: schemas_1.ChannelType.GUILD_TEXT },
            })).id)
        : null;
    await (0, database_1.getDatabase)()
        .transaction(async (manager) => {
        if (!guild.features.includes("ALIASABLE_NAMES"))
            await manager.delete(database_1.Invite, { guild_id, vanity_url: true });
        if (code && !(await manager.findOne(database_1.Invite, { where: { code }, select: { code: true } })))
            await manager.insert(database_1.Invite, {
                vanity_url: true,
                code,
                temporary: false,
                uses: 0,
                max_uses: 0,
                max_age: 0,
                created_at: new Date(),
                guild_id,
                channel_id: channel_id,
                flags: 0,
            });
        await manager.update(database_1.Guild, { id: guild_id }, { vanity_url_code: code });
    })
        .catch((error) => {
        const reason = String(error.driverError?.code ?? error.code ?? "");
        if (reason === "23505" || reason.startsWith("SQLITE_CONSTRAINT"))
            throw taken();
        throw error;
    });
    await database_1.Guild.emitUpdate(guild_id);
    return res.json({ code });
});
exports.default = router;
//# sourceMappingURL=vanity-url.js.map