"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "ApplicationDetectableResponse",
        },
    },
    spacebarOnly: false, // not part of public openapi
}), async (req, res) => {
    const cache = await util_1.DetectableGames.load();
    res.set("Cache-Control", `public, max-age=${Math.floor((cache.expires - Date.now()) / 1000)}, s-maxage=${Math.floor((cache.expires - Date.now()) / 1000)}, immutable`)
        .status(200)
        .json(cache.games);
});
exports.default = router;
//# sourceMappingURL=detectable.js.map