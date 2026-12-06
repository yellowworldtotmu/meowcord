"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    await (0, util_1.ensureStandardStickerPacks)();
    const pack = await (0, util_1.findStickerPack)(req.params.pack_id);
    if (!pack)
        throw new HTTPError_1.HTTPError("Unknown sticker pack", 404);
    res.json(pack);
});
exports.default = router;
//# sourceMappingURL=index.js.map