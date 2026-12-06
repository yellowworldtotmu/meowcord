"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/util");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const federationMedia_1 = require("../util/federationMedia");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/{*path}", async (req, res) => {
    const path = req.originalUrl.split("?")[0];
    const start = path.indexOf(`${util_1.FEDERATION_MEDIA_PREFIX}/`);
    const parsed = start === -1 ? null : (0, util_1.parseFederationMediaPath)(path.slice(start + util_1.FEDERATION_MEDIA_PREFIX.length));
    if (!parsed)
        return res.status(404).type("text/plain").send("Not a federated media path");
    return (0, federationMedia_1.sendRemoteMedia)(req, res, (0, federationMoves_1.resolveInstanceId)(parsed.instance), parsed.pathname, (0, federationMedia_1.requestSearch)(req));
});
exports.default = router;
//# sourceMappingURL=federation-media.js.map