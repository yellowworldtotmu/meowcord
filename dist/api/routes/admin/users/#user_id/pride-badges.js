"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const AdminUserCustomization_1 = require("@spacebar/api/util/handlers/AdminUserCustomization");
const prideBadges_1 = require("@spacebar/api/util/utility/prideBadges");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const catalog = () => prideBadges_1.PRIDE_BADGES.map((badge) => ({
    ...badge,
    icon_url: `${(util_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "")}/badge-icons/${badge.icon}.png`,
}));
router.get("/", (0, middlewares_1.route)({ right: "VIEW_USERS", spacebarOnly: true }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req);
    const user = await database_1.User.findOneOrFail({
        where: { id: target.id },
        select: { id: true, pride_badges: true },
    });
    res.json({ flags: user.pride_badges || [], catalog: catalog() });
});
router.patch("/", (0, middlewares_1.route)({ right: "MANAGE_USERS", spacebarOnly: true, requestBody: "PrideBadgesSchema" }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req, "pride badges");
    const { flags } = req.body;
    if (!Array.isArray(flags) || flags.length > prideBadges_1.PRIDE_BADGES.length || flags.some((slug) => typeof slug !== "string" || !prideBadges_1.PRIDE_BADGES.some((badge) => badge.slug === slug)))
        throw (0, util_1.FieldErrors)({
            flags: { code: "BASE_TYPE_INVALID", message: "Choose flags from the pride badge catalog." },
        });
    const selected = [...new Set(flags)];
    const changed = await (0, database_1.getDatabase)().transaction(async (manager) => {
        const result = await manager
            .createQueryBuilder()
            .update(database_1.User)
            .set({ pride_badges: selected })
            .where("id = :id", { id: target.id })
            .andWhere((0, Sql_1.isSqlite)() ? "pride_badges IS DISTINCT FROM :selected" : "pride_badges IS DISTINCT FROM :selected::text[]", { selected })
            .execute();
        if (result.affected)
            await (0, AdminUserCustomization_1.recordAdminCustomization)(req, target.id, "pride_badges", ["pride_badges"], manager);
        return !!result.affected;
    });
    if (changed)
        await (0, util_1.broadcastUserUpdate)(target.id, selected);
    res.json({ flags: selected, catalog: catalog() });
});
exports.default = router;
//# sourceMappingURL=pride-badges.js.map