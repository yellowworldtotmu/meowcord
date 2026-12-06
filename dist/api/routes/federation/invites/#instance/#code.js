"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationHome_1 = require("@spacebar/api/util/utility/federationHome");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ spacebarOnly: true, description: "Preview an invite of a server on another instance, fetched through this instance" }), async (req, res) => {
    const result = await (0, federationHome_1.previewRemoteInvite)(req.user_id, String(req.params.instance).toLowerCase(), String(req.params.code));
    res.status(result.status).json(result.body);
});
router.post("/", (0, middlewares_1.route)({ spacebarOnly: true, description: "Join a server on another instance through one of its invites. Answers like POST /invites/:code" }), async (req, res) => {
    const result = await (0, federationHome_1.joinRemoteInvite)(req.user_id, String(req.params.instance).toLowerCase(), String(req.params.code));
    res.status(result.status).json(result.body);
});
exports.default = router;
//# sourceMappingURL=#code.js.map