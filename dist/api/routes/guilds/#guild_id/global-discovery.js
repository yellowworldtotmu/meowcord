"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
const ownedGuild = async (req) => {
    const guild = await database_1.Guild.findOne({
        where: { id: req.params.guild_id },
        select: { id: true, owner_id: true, system_channel_id: true, global_discovery: true, global_discovery_hidden: true, global_discovery_verified: true },
    });
    if (!guild)
        throw new HTTPError_1.HTTPError("Unknown Guild", 404);
    if (guild.owner_id !== req.user_id)
        throw new HTTPError_1.HTTPError("Only the server owner can change this", 403);
    return guild;
};
const describe = async (guild, invite) => {
    const id = (0, federation_1.instanceId)();
    const document = await (0, federation_1.currentDocument)();
    const canonical = id ? (0, util_1.canonicalId)(guild.id, id) : null;
    const url = (0, federation_1.instanceUrl)();
    const status = !guild.global_discovery
        ? "off"
        : guild.global_discovery_hidden
            ? "hidden"
            : !invite
                ? "no_invite"
                : !guild.global_discovery_verified
                    ? "unverified"
                    : canonical && util_1.Config.get().federation.discovery.verification === "registry"
                        ? (0, federation_1.guildRegistryStatus)(document, canonical, await (0, federation_1.localBlocks)())
                        : "pending";
    return {
        enabled: guild.global_discovery,
        hidden: guild.global_discovery_hidden,
        verified: guild.global_discovery_verified,
        status,
        canonical_id: canonical,
        invite_url: invite && url ? `${url}/invite/${invite}` : null,
        federation_enabled: util_1.Config.get().federation.enabled,
        registry_live: (0, util_1.isDocumentLive)(document),
    };
};
router.get("/", (0, middlewares_1.route)({ description: "Whether this server shows on other instances, for its owner" }), async (req, res) => {
    const guild = await ownedGuild(req);
    const invite = guild.global_discovery ? await (0, federation_1.permanentInvite)(guild.id) : null;
    res.json(await describe(guild, invite));
});
router.patch("/", (0, middlewares_1.route)({ requestBody: "GuildGlobalDiscoverySchema", description: "Turn Show on other instances on or off. Turning it on creates a permanent invite when the server has none." }), async (req, res) => {
    const { enabled } = req.body;
    const guild = await ownedGuild(req);
    const invite = enabled ? await (0, federation_1.ensurePermanentInvite)(guild) : null;
    if (enabled && !invite)
        throw new HTTPError_1.HTTPError("Add a text channel first, so people from other instances have somewhere to land", 400);
    guild.global_discovery = enabled;
    await database_1.Guild.update({ id: guild.id }, { global_discovery: enabled });
    (0, federation_1.invalidateSignedDiscoveryList)();
    if (guild.global_discovery_verified && !guild.global_discovery_hidden)
        (0, federation_1.announceSoon)();
    res.json(await describe(guild, invite));
});
exports.default = router;
//# sourceMappingURL=global-discovery.js.map