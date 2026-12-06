"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "List status page components" }), async (req, res) => {
    res.json((await database_1.StatusComponent.find({ order: { position: "ASC", id: "ASC" } })).map(util_1.serializeComponent));
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStatusComponentSchema",
    description: "Add a status page component",
}), async (req, res) => {
    const body = req.body;
    const last = await database_1.StatusComponent.findOne({
        where: {},
        order: { position: "DESC" },
        select: { position: true },
    });
    const component = await database_1.StatusComponent.create({
        name: body.name.trim(),
        description: body.description?.trim() || null,
        status: body.status ?? "operational",
        position: body.position ?? (last ? last.position + 1 : 0),
    }).save();
    res.status(201).json((0, util_1.serializeComponent)(component));
});
exports.default = router;
//# sourceMappingURL=index.js.map