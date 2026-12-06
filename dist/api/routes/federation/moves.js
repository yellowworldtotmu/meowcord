"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Instance ids that changed. previous lists the ids this instance had before, and moved maps each old id of another instance to its current id. Clients use it to check end-to-end encrypted messages sent before a move.",
}), (req, res) => {
    res.json({
        instance: (0, federation_1.instanceId)(),
        previous: (0, federationMoves_1.ownPreviousIds)(),
        moved: Object.fromEntries([...(0, federationMoves_1.instanceAliases)().keys()].map((from) => [from, (0, federationMoves_1.resolveInstanceId)(from)])),
    });
});
exports.default = router;
//# sourceMappingURL=moves.js.map