"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    description: "This instance's federation identity: protocol version, instance id, public key and registration state",
}), (req, res) => {
    const document = (0, federation_1.wellKnownDocument)();
    if (!document)
        return res.status(503).json({ message: "This instance has no public address or federation key yet", code: 503 });
    res.set("Cache-Control", "public, max-age=300");
    res.set("Access-Control-Allow-Origin", "*");
    res.json(document);
});
exports.default = router;
//# sourceMappingURL=index.js.map