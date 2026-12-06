"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Sticker",
        },
    },
}), async (req, res) => {
    const { sticker_id } = req.params;
    res.json(await database_1.Sticker.findOne({ where: { id: sticker_id } }));
});
router.get("/guild", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Sticker",
        },
    },
}), async (req, res) => {
    const { sticker_id } = req.params;
    const sticker = await database_1.Sticker.findOne({
        where: { id: sticker_id },
        relations: { guild: true },
    });
    res.json(await sticker?.guild?.toDiscoverableGuild());
});
exports.default = router;
//# sourceMappingURL=index.js.map