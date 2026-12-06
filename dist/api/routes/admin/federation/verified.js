"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Servers from the discovery lists of approved instances and peers, and whether this instance's admins verified them",
}), async (req, res) => {
    res.json(await (0, federation_1.remoteDiscoveryCandidates)());
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminFederationVerifySchema",
    description: "Verify a remote server for this instance's Discovery, or take the verification back",
}), async (req, res) => {
    const { id, verified } = req.body;
    const parsed = (0, util_1.parseCanonicalId)(id);
    if (!parsed)
        throw new HTTPError_1.HTTPError("Use a canonical id such as @123@meow.example", 400);
    if (verified)
        await database_1.FederationVerifiedGuild.save(database_1.FederationVerifiedGuild.create({ id, instance: parsed.instance, verified_at: new Date(), verified_by: req.user_id }));
    else
        await database_1.FederationVerifiedGuild.delete({ id });
    (0, federation_1.invalidateDirectory)();
    res.json({ id, verified });
});
exports.default = router;
//# sourceMappingURL=verified.js.map