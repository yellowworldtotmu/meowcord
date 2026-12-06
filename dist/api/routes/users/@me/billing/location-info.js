"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    // TODO: subdivision_code (optional)
    const country_code = (await util_1.IpDataClient.getIpInfo(req.ip))?.country_code;
    res.json({ country_code: country_code }).status(200);
});
exports.default = router;
//# sourceMappingURL=location-info.js.map