"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationHost_1 = require("@spacebar/api/util/utility/federationHost");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ spacebarOnly: true, authentication: "never", description: "A server as one remote member sees it. Needs a signed request from that member's home instance." }), (0, federationNetwork_1.federationHandler)(async (req, sender) => ({ body: await (0, federationHost_1.hostSnapshot)(sender, String(req.params.guild_id), String(req.query.actor ?? "")) })));
exports.default = router;
//# sourceMappingURL=snapshot.js.map