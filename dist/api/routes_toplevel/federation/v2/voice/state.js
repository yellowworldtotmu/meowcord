"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const federationVoice_1 = require("@spacebar/api/util/utility/federationVoice");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "Join, move or leave a voice channel as a remote user's shadow, like gateway op 4 for a local user. Needs a signed request from that user's home instance.",
}), (0, federationNetwork_1.federationHandler)(async (req, sender, body) => ({ body: await (0, federationVoice_1.hostVoiceState)(sender, body) })));
exports.default = router;
//# sourceMappingURL=state.js.map