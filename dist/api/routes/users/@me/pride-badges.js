"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const middlewares_1 = require("@spacebar/api/middlewares");
const prideBadges_1 = require("@spacebar/api/util/utility/prideBadges");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, pride_badges: true },
    });
    res.json({ flags: user.pride_badges ?? [], catalog: prideBadges_1.PRIDE_BADGE_CATALOG });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "PrideBadgesSchema",
    responses: { 200: {}, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { flags } = req.body;
    if (!Array.isArray(flags) || flags.length > prideBadges_1.PRIDE_BADGES.length || flags.some((slug) => typeof slug !== "string" || !prideBadges_1.PRIDE_BADGES.some((badge) => badge.slug === slug)))
        throw (0, util_1.FieldErrors)({
            flags: { code: "BASE_TYPE_INVALID", message: "Choose flags from the pride badge catalog." },
        });
    const selected = [...new Set(flags)];
    const result = await database_1.User.createQueryBuilder()
        .update(database_1.User)
        .set({ pride_badges: selected })
        .where("id = :user_id", { user_id: req.user_id })
        .andWhere((0, Sql_1.isSqlite)() ? "pride_badges IS DISTINCT FROM :selected" : "pride_badges IS DISTINCT FROM :selected::text[]", { selected })
        .execute();
    if (result.affected)
        await (0, util_1.broadcastUserUpdate)(req.user_id, selected);
    res.json({ flags: selected, catalog: prideBadges_1.PRIDE_BADGE_CATALOG });
});
exports.default = router;
//# sourceMappingURL=pride-badges.js.map