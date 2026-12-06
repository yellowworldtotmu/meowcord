"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "An instance that changed its id tells this instance about it. The body carries a move statement signed with the key the old id had, and the request is signed with the key the new id serves.",
}), async (req, res) => {
    try {
        if (!util_1.Config.get().federation.enabled)
            throw new util_1.FederationRequestError("not_federated", "Federation is turned off on this instance", 403);
        const sender = (0, util_1.signedRequestSender)(req.headers);
        res.json(await (0, federationMoves_1.receiveDirectMove)(req, sender, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)));
    }
    catch (error) {
        const { status, body } = (0, federationNetwork_1.federationError)(error);
        res.status(status).json(body);
    }
});
exports.default = router;
//# sourceMappingURL=move.js.map