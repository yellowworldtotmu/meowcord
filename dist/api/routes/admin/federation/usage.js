"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationQuota_1 = require("@spacebar/api/util/utility/federationQuota");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Rows each other instance holds on this one: id mappings, shadow users, mirror servers, remembered event ids and queued events, with the limits",
}), async (req, res) => {
    res.json(await (0, federationQuota_1.federationUsage)());
});
exports.default = router;
//# sourceMappingURL=usage.js.map