"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Fetch the registry document now and refresh peer discovery lists" }), async (req, res) => {
    await (0, federation_1.refreshRegistry)();
    (0, federationNetwork_1.invalidateTrust)();
    res.json(await (0, federation_1.federationStatus)());
});
exports.default = router;
//# sourceMappingURL=refresh.js.map