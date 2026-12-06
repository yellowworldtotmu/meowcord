"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const federationRelay_1 = require("@spacebar/api/util/utility/federationRelay");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "Run an API call as a remote user's shadow. Needs a signed request from that user's home instance." }), (0, federationNetwork_1.federationHandler)(async (req, sender, body) => ({ body: await (0, federationRelay_1.executeRelay)(req, sender, body) })));
exports.default = router;
//# sourceMappingURL=relay.js.map