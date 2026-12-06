"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminFederationGuildSchema",
    description: "Verify a server for other instances, take the verification back, or hide it. Only verified servers whose owner turned on Show on other instances are published. Verifying also shows a hidden server again. The owner's switch stays as it is.",
}), async (req, res) => {
    const { verified, hidden } = req.body;
    if (verified === undefined && hidden === undefined)
        throw new HTTPError_1.HTTPError("Send verified or hidden", 400);
    const changes = {
        ...(verified === undefined ? {} : { global_discovery_verified: verified }),
        ...(hidden === undefined ? (verified ? { global_discovery_hidden: false } : {}) : { global_discovery_hidden: hidden }),
    };
    const result = await database_1.Guild.update({ id: req.params.guild_id }, changes);
    if (!result.affected)
        throw new HTTPError_1.HTTPError("Unknown Guild", 404);
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: req.params.guild_id },
        select: { id: true, global_discovery_verified: true, global_discovery_hidden: true },
    });
    (0, federation_1.invalidateDirectory)();
    (0, federation_1.announceSoon)();
    res.json({ id: guild.id, verified: guild.global_discovery_verified, hidden: guild.global_discovery_hidden });
});
exports.default = router;
//# sourceMappingURL=#guild_id.js.map