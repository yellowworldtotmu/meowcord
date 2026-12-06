"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Send a signed announce to the registry now, even when daily announces are off" }), async (req, res) => {
    await (0, federation_1.announce)(true);
    res.json(await (0, federation_1.federationStatus)());
});
exports.default = router;
//# sourceMappingURL=announce.js.map