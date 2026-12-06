"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
const bulkBan = async (req) => {
    const { guild_id } = req.params;
    const body = (req.body ?? {});
    const userIds = Array.isArray(body.user_ids) ? [...new Set(body.user_ids.map(String))] : null;
    const max = util_1.Config.get().limits.guild.maxBulkBanUsers;
    if (!userIds?.length || userIds.length > max)
        throw (0, util_1.FieldErrors)({
            user_ids: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Must be between 1 and ${max} in length.`,
            },
        });
    const delete_message_seconds = (0, util_2.banDeleteSeconds)(body);
    const reason = (0, fieldCaps_1.auditLogReason)(req.headers["x-audit-log-reason"]);
    const valid = userIds.filter((user_id) => /^\d{1,20}$/.test(user_id));
    const allowed = await (0, util_2.bannableUsers)(guild_id, req.user_id, valid);
    const { banned } = await (0, util_2.banUsers)({
        guild_id,
        user_ids: allowed,
        executor_id: req.user_id,
        reason,
        delete_message_seconds,
    });
    const banned_users = userIds.filter((user_id) => banned.includes(user_id));
    const failed_users = userIds.filter((user_id) => !banned.includes(user_id));
    if (!banned_users.length)
        throw util_1.DiscordApiErrors.BULK_BAN_FAILED;
    return { guild_id, banned_users, failed_users };
};
const bulkBanRoute = (0, middlewares_1.route)({
    requestBody: "BulkBanSchema",
    permission: ["BAN_MEMBERS", "MANAGE_GUILD"],
    responses: {
        200: {
            body: "Ban",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
});
router.post("/", bulkBanRoute, async (req, res) => {
    const { banned_users, failed_users } = await bulkBan(req);
    return res.json({ banned_users, failed_users });
});
router.post("/v2", bulkBanRoute, async (req, res) => {
    const { guild_id, banned_users, failed_users } = await bulkBan(req);
    await (0, util_1.emitEvent)({
        event: "GUILD_BULK_BAN_UPDATE",
        user_id: req.user_id,
        data: { guild_id, bulk_ban: { banned_users, failed_users } },
    });
    return res.json({ banned_users, failed_users });
});
exports.default = router;
//# sourceMappingURL=bulk-ban.js.map