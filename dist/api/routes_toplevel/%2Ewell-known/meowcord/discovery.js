"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "Signed list of this instance's servers whose owners turned on Show on other instances",
}), async (req, res) => {
    const envelope = await (0, federation_1.signedDiscoveryList)();
    if (!envelope)
        return res.status(503).json({ message: "This instance has no public address or federation key yet", code: 503 });
    res.set("Cache-Control", "public, max-age=300");
    res.set("Access-Control-Allow-Origin", "*");
    res.json(envelope);
});
exports.default = router;
//# sourceMappingURL=discovery.js.map