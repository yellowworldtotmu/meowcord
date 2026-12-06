"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStatusComponentUpdateSchema",
    description: "Edit a status page component",
}), async (req, res) => {
    const body = req.body;
    const component = await database_1.StatusComponent.findOneOrFail({
        where: { id: req.params.component_id },
    });
    if (body.name !== undefined)
        component.name = body.name.trim();
    if (body.description !== undefined)
        component.description = body.description?.trim() || null;
    if (body.status !== undefined)
        component.status = body.status;
    if (body.position !== undefined)
        component.position = body.position;
    component.updated_at = new Date();
    await component.save();
    res.json((0, util_1.serializeComponent)(component));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Remove a status page component",
    responses: { 204: {} },
}), async (req, res) => {
    const id = req.params.component_id;
    await database_1.StatusComponent.findOneOrFail({ where: { id }, select: { id: true } });
    await database_1.StatusIncident.query(`UPDATE "status_incidents" SET "component_ids" = ${(0, Sql_1.sqlArrayRemove)('"component_ids"', "CAST($1 AS bigint)")}`, [id]);
    await database_1.StatusComponent.delete({ id });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map