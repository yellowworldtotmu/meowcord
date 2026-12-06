"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const automodReports_1 = require("@spacebar/api/util/utility/automodReports");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "An automod report from another instance about one of this instance's users. It opens a report in the Reports queue. Needs a signed request.",
}), (0, federationNetwork_1.federationHandler)(async (req, sender, body) => ({ body: await (0, automodReports_1.receiveAutomodReport)(sender, (0, federationNetwork_1.ownInstance)(), body) })));
exports.default = router;
//# sourceMappingURL=reports.js.map