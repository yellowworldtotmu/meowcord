"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const AdminUserCustomization_1 = require("@spacebar/api/util/handlers/AdminUserCustomization");
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "VIEW_USERS", spacebarOnly: true }), async (req, res) => {
    const target = await (0, AdminUserCustomization_1.adminCustomizationTarget)(req);
    const entries = await database_1.AuditLog.find({
        where: {
            target_id: target.id,
            guild_id: (0, typeorm_1.IsNull)(),
            action_type: AdminUserCustomization_1.ADMIN_USER_CUSTOMIZATION_ACTION,
        },
        order: { id: "DESC" },
        take: 50,
        select: {
            id: true,
            user_id: true,
            target_id: true,
            options: true,
            changes: true,
            reason: true,
        },
    });
    res.json({ entries });
});
exports.default = router;
//# sourceMappingURL=customization-audit.js.map