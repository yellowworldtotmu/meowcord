"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federationShadows_1 = require("@spacebar/api/util/utility/federationShadows");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Resolve a name@instance handle to a user with a local id, for friend requests and DMs",
    query: { handle: { type: "string", required: true, description: "name@instance" } },
}), async (req, res) => {
    const handle = typeof req.query.handle === "string" ? req.query.handle : "";
    const id = await (0, federationShadows_1.lookupRemoteHandle)(handle);
    if (!id)
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    res.json(await database_1.User.getPublicUser(id));
});
exports.default = router;
//# sourceMappingURL=lookup.js.map