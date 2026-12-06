"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminBadgeUpdateSchema",
    description: "Edit a profile badge",
}), async (req, res) => {
    const body = req.body;
    const badge = await database_1.Badge.findOneOrFail({ where: { id: req.params.badge_id } });
    const icon = await (0, index_1.resolveBadgeIcon)(body);
    if (icon)
        badge.icon = icon;
    if (body.description !== undefined)
        badge.description = body.description.trim();
    if (body.link !== undefined)
        Object.assign(badge, { link: body.link?.trim() || null });
    await badge.save();
    res.json((0, index_1.serializeBadge)(badge));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete a profile badge and take it off everyone who has it",
    responses: { 204: {} },
}), async (req, res) => {
    const id = req.params.badge_id;
    await database_1.Badge.findOneOrFail({ where: { id }, select: { id: true } });
    await database_1.User.query(`UPDATE "users" SET "badge_ids" = ${(0, Sql_1.sqlArrayRemove)('"badge_ids"', "CAST($1 AS bigint)")} WHERE ${(0, Sql_1.sqlArrayIncludes)("CAST($1 AS bigint)", '"badge_ids"')}`, [
        id,
    ]);
    await database_1.Badge.delete({ id });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map