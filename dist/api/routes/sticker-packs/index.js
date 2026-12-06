"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "StickersResponse",
        },
    },
}), async (req, res) => {
    await (0, util_1.ensureStandardStickerPacks)();
    const sticker_packs = await (0, util_1.findPickerStickerPacks)();
    res.json({ sticker_packs });
});
exports.default = router;
//# sourceMappingURL=index.js.map