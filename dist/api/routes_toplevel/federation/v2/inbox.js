"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationEvents_1 = require("@spacebar/api/util/utility/federationEvents");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "Gateway events from a host instance for this instance's users. Needs a signed request." }), (0, federationNetwork_1.federationHandler)(async (req, sender, body) => ({ body: await (0, federationEvents_1.handleInbox)(sender, body) })));
exports.default = router;
//# sourceMappingURL=inbox.js.map