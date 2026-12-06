"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const e2ee_1 = require("@spacebar/api/util/utility/e2ee");
const federationE2ee_1 = require("@spacebar/api/util/utility/federationE2ee");
const federationHost_1 = require("@spacebar/api/util/utility/federationHost");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/lookup", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "Public profile of one of this instance's users by username. Needs a signed request." }), (0, federationNetwork_1.federationHandler)(async (req) => {
    const username = typeof req.query.username === "string" ? req.query.username.trim().toLowerCase() : "";
    if (!/^[a-z0-9_.]{2,32}$/.test(username))
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    return { body: await (0, federationHost_1.hostUser)({ username }) };
}));
router.get("/:user_id", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "Public profile of one of this instance's users by canonical id. Needs a signed request." }), (0, federationNetwork_1.federationHandler)(async (req) => {
    const parsed = (0, util_1.parseCanonicalId)(req.params.user_id);
    if (!parsed || parsed.instance !== (0, federationNetwork_1.ownInstance)())
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    return { body: await (0, federationHost_1.hostUser)({ id: parsed.id }) };
}));
router.get("/:user_id/e2ee", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "Encryption keys of one of this instance's users, as /e2ee/keys/query answers them. Only for instances with a user who shares a conversation or friendship with them. Needs a signed request.",
}), (0, federationNetwork_1.federationHandler)(async (req, sender) => {
    const parsed = (0, util_1.parseCanonicalId)(req.params.user_id);
    if (!parsed || parsed.instance !== (0, federationNetwork_1.ownInstance)())
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    const user = await database_1.User.findOne({ where: { id: parsed.id }, select: { id: true, federated_instance: true, deleted: true } });
    if (!user || user.federated_instance || user.deleted)
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    const channel = typeof req.query.channel === "string" ? req.query.channel : undefined;
    if (!(await (0, federationE2ee_1.sharesWithInstance)(user.id, sender, channel)))
        throw new util_1.FederationRequestError("not_shared", "This user shares no conversation or friendship with a user of the sending instance", 403);
    return { body: (await (0, e2ee_1.localE2eeUserKeys)([user.id]))[user.id] };
}));
exports.default = router;
//# sourceMappingURL=users.js.map