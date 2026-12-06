"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("@spacebar/database");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id, role_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    // Does not return results for the @everyone role
    if (guild_id == role_id)
        return res.json([]);
    // TODO: Is this route really not paginated?
    const members = await database_1.Member.find({
        select: { index: true, id: true },
        where: {
            roles: {
                id: role_id,
            },
            guild_id,
        },
        take: 100,
    });
    return res.json(members.map((x) => x.id));
});
exports.default = router;
//# sourceMappingURL=member-ids.js.map