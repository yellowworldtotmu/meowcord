"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "VoiceRegionListResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    //TODO we should use an enum for guild's features and not hardcoded strings
    return res.json(await (0, util_1.getVoiceRegions)(req.ip, guild.features.includes("VIP_REGIONS")));
});
exports.default = router;
//# sourceMappingURL=regions.js.map