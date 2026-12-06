"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { identity_guild_id, identity_enabled } = req.body;
    const user = await database_1.User.findOneOrFail({ where: { id: req.user_id } });
    if (!identity_guild_id || identity_enabled === false) {
        user.primary_guild = {
            identity_guild_id: identity_guild_id ?? null,
            identity_enabled: false,
            tag: null,
            badge: null,
        };
    }
    else {
        await database_1.Member.IsInGuildOrFail(req.user_id, identity_guild_id);
        const guild = await database_1.Guild.findOne({
            where: { id: identity_guild_id },
            select: { id: true, profile: true },
        });
        if (!guild)
            throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
        if (!guild.profile?.tag)
            throw new HTTPError_1.HTTPError("This server does not have a server tag", 400);
        user.primary_guild = {
            identity_guild_id,
            identity_enabled: true,
            tag: guild.profile.tag,
            badge: guild.profile.badge_hash ?? null,
        };
    }
    await user.save();
    const data = user.toPrivateUser();
    await (0, util_1.emitEvent)({
        event: "USER_UPDATE",
        user_id: req.user_id,
        data: data,
    });
    await (0, util_1.broadcastUserUpdate)(req.user_id);
    res.json(data);
});
exports.default = router;
//# sourceMappingURL=clan.js.map