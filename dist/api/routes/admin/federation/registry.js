"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "The last registry document this instance accepted: approved instances, blocks and the discovery index" }), async (req, res) => {
    res.json({ document: await (0, federation_1.currentDocument)() });
});
exports.default = router;
//# sourceMappingURL=registry.js.map