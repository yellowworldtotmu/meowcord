"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const HTTPError_1 = require("lambert-server/HTTPError");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const adminCounts_1 = require("@spacebar/api/util/utility/adminCounts");
const router = (0, express_1.Router)({ mergeParams: true });
const revision = (0, util_2.getRevInfoOrFail)();
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Instance overview for the admin dashboard, including which admin areas the caller can access",
}), async (req, res) => {
    const rights = req.rights;
    if (!rights.any([...util_1.ADMIN_PANEL_RIGHTS]))
        throw new HTTPError_1.HTTPError("This account does not have admin access", 403);
    const counts = await (0, adminCounts_1.adminCounts)();
    const { general } = util_2.Config.get();
    res.json({
        instance: {
            id: general.instanceId,
            name: (0, util_2.instanceName)(),
            description: general.instanceDescription,
            image: (0, util_2.brandImageUrls)().icon ?? general.image,
        },
        counts: counts.value,
        counts_sampled_at: counts.sampled_at,
        counts_refresh_seconds: adminCounts_1.ADMIN_COUNTS_TTL_MS / 1000,
        uptime: process.uptime(),
        revision,
        access: {
            operator: rights.has("OPERATOR"),
            settings: rights.has("OPERATOR"),
            status: rights.has("OPERATOR"),
            users: rights.has("VIEW_USERS"),
            manage_users: rights.has("MANAGE_USERS"),
            moderate: rights.has("MODERATE_USERS"),
            support: rights.has("SUPPORT_USERS"),
            guilds: rights.has("MANAGE_GUILDS"),
            reports: rights.has("VIEW_MODERATION"),
            messages: rights.has("MANAGE_MESSAGES"),
            staff: rights.has("MANAGE_STAFF"),
            audit: rights.has("VIEW_AUDIT_LOG"),
            system: rights.has("OPERATOR"),
        },
        rights: rights.bitfield.toString(),
        staff_roles: (0, util_2.rolesOf)(req.user_id, await (0, util_2.loadStaffRoles)()).map((role) => ({ id: role.id, name: role.name, color: role.color, position: role.position })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map