"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    permission: "MANAGE_GUILD",
    responses: {
        204: {},
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    const channel_id = (0, util_1.safetyChannelId)(guild);
    if (channel_id)
        await (0, util_1.postGuildSystemMessage)({
            guild_id,
            channel_id,
            author: await database_1.User.findOneOrFail({ where: { id: req.user_id } }),
            type: schemas_1.MessageType.GUILD_INCIDENT_REPORT_RAID,
        });
    return res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=report-raid.js.map