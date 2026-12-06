"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const util_1 = require("@spacebar/util");
const discovery_1 = require("../../discovery");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "One server from the Other instances directory with its welcome screen, read from this instance's cached listings so the browser never contacts the other instance",
}), async (req, res) => {
    const id = String(req.params.guild_id ?? "");
    const guild = (0, util_1.parseCanonicalId)(id) ? await (0, federation_1.directoryGuild)(id) : null;
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    res.set("Cache-Control", "private, max-age=30");
    const [marked] = (await (0, discovery_1.markJoined)({ guilds: [guild] }, req.user_id)).guilds;
    res.json(marked);
});
exports.default = router;
//# sourceMappingURL=#guild_id.js.map