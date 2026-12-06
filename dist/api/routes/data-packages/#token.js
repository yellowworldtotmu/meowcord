"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Storage_1 = require("@spacebar/cdn/util/Storage");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ authentication: "never", responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const decoded = (0, util_1.readTicket)(req.params.token, "harvest");
    if (!decoded?.uid || !decoded.hid)
        throw new HTTPError_1.HTTPError("Unknown data package", 404);
    const file = await Storage_1.storage.get((0, util_1.harvestPath)(decoded.uid, decoded.hid));
    if (!file)
        throw new HTTPError_1.HTTPError("Unknown data package", 404);
    res.set("Content-Type", "application/zip");
    res.set("Content-Disposition", `attachment; filename="package-${decoded.hid}.zip"`);
    res.send(file);
});
exports.default = router;
//# sourceMappingURL=#token.js.map