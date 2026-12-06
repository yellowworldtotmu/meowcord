"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "VoiceRegionListResponse",
        },
    },
}), async (req, res) => {
    res.json(await (0, util_1.getVoiceRegions)(req.ip, true)); //vip true?
});
exports.default = router;
//# sourceMappingURL=regions.js.map