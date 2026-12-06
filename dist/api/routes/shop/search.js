"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const list = (value) => [value]
    .flat()
    .flatMap((x) => (typeof x === "string" ? x.split(",") : []))
    .filter(Boolean);
const number = (value) => (typeof value === "string" && /^\d+$/.test(value) ? Number(value) : undefined);
// the shop's browse tabs and search box
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const { item_types, search, sort_type, sort_direction, offset, limit, is_first_party } = req.query;
    res.json(await util_1.Collectibles.search({
        item_types: list(item_types),
        search: typeof search === "string" ? search.slice(0, 100) : undefined,
        sort_type: typeof sort_type === "string" ? sort_type : undefined,
        sort_direction: typeof sort_direction === "string" ? sort_direction : undefined,
        offset: number(offset),
        limit: number(limit),
        first_party: is_first_party === "false" ? false : undefined,
    }));
});
exports.default = router;
//# sourceMappingURL=search.js.map