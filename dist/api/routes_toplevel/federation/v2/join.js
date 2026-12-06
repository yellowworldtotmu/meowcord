"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationHost_1 = require("@spacebar/api/util/utility/federationHost");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "Join a remote user to a server through an invite and answer the server snapshot. Needs a signed request." }), (0, federationNetwork_1.federationHandler)((req, sender, body) => (0, federationHost_1.hostJoin)(req, sender, body)));
exports.default = router;
//# sourceMappingURL=join.js.map