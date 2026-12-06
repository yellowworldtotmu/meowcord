"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federation_1 = require("@spacebar/api/util/utility/federation");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.delete("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Lift one of this instance's own blocks. Registry blocks can't be lifted here." }), async (req, res) => {
    const result = await database_1.FederationBlock.delete({ id: req.params.block_id });
    if (!result.affected)
        throw new HTTPError_1.HTTPError("Unknown block", 404);
    (0, federation_1.invalidateDirectory)();
    (0, federationNetwork_1.invalidateTrust)();
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#block_id.js.map