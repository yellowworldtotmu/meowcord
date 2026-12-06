"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Local servers whose owners turned on Show on other instances, with whether this instance verified them and their registry status",
}), async (req, res) => {
    const guilds = await database_1.Guild.find({
        where: { global_discovery: true },
        select: { id: true, name: true, icon: true, member_count: true, owner_id: true, global_discovery_hidden: true, global_discovery_verified: true },
        order: { member_count: "DESC" },
        take: 1000,
    });
    const id = (0, federation_1.instanceId)();
    const url = (0, federation_1.instanceUrl)();
    const [document, local] = await Promise.all([(0, federation_1.currentDocument)(), (0, federation_1.localBlocks)()]);
    const mode = util_1.Config.get().federation.discovery.verification;
    res.json(await Promise.all(guilds.map(async (guild) => {
        const invite = await (0, federation_1.permanentInvite)(guild.id);
        const canonical = id ? (0, util_1.canonicalId)(guild.id, id) : null;
        return {
            id: guild.id,
            canonical_id: canonical,
            name: guild.name,
            icon_url: (0, federation_1.guildIconUrl)(guild),
            member_count: guild.member_count ?? 0,
            owner_id: guild.owner_id,
            hidden: guild.global_discovery_hidden,
            verified: guild.global_discovery_verified,
            invite_url: invite && url ? `${url}/invite/${invite}` : null,
            registry_status: !canonical ? "unknown" : (0, federation_1.guildRegistryStatus)(document, canonical, local),
            verification: mode,
        };
    })));
});
exports.default = router;
//# sourceMappingURL=index.js.map