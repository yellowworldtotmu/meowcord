"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const AdminUserCustomization_1 = require("@spacebar/api/util/handlers/AdminUserCustomization");
const database_1 = require("@spacebar/database");
const ProfileWidgetSelection_1 = require("@spacebar/api/util/handlers/ProfileWidgetSelection");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "VIEW_USERS", spacebarOnly: true }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req);
    const user = await database_1.User.findOneOrFail({
        where: { id: target.id },
        select: { id: true, profile_widgets: true },
    });
    res.json({ widgets: user.profile_widgets || [] });
});
router.put("/", (0, middlewares_1.route)({ right: "MANAGE_USERS", spacebarOnly: true }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req, "profile widgets");
    const widgets = await (0, ProfileWidgetSelection_1.validateProfileWidgetSelection)(target.id, req.body?.widgets);
    await (0, database_1.getDatabase)().transaction(async (manager) => {
        await manager.update(database_1.User, { id: target.id }, { profile_widgets: widgets });
        await (0, AdminUserCustomization_1.recordAdminCustomization)(req, target.id, "profile_widgets", ["profile_widgets"], manager);
    });
    await (0, util_1.broadcastUserUpdate)(target.id);
    res.json({ widgets });
});
exports.default = router;
//# sourceMappingURL=widgets.js.map