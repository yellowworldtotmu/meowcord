"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const STATUSES = ["SUBMITTED", "REJECTED", "APPROVED"];
const SNOWFLAKE = /^\d{1,20}$/;
router.get("/", (0, middlewares_1.route)({ permission: "KICK_MEMBERS" }), async (req, res) => {
    const { guild_id } = req.params;
    const { status = "SUBMITTED", before, after } = req.query;
    if (!STATUSES.includes(status))
        throw (0, util_1.FieldErrors)({
            status: {
                code: "BASE_TYPE_CHOICES",
                message: `Value must be one of ${STATUSES.join(", ")}.`,
            },
        });
    const limit = Math.min(Math.max(Number.parseInt(String(req.query.limit ?? "100"), 10) || 100, 1), 100);
    const base = {
        guild_id,
        application_status: status,
    };
    const where = {
        ...base,
        ...(before && SNOWFLAKE.test(before) && { id: (0, typeorm_1.LessThan)(before) }),
        ...(after && SNOWFLAKE.test(after) && { id: (0, typeorm_1.MoreThan)(after) }),
    };
    const [requests, total] = await Promise.all([
        database_1.GuildJoinRequest.find({
            where,
            relations: { user: true, actioned_by: true },
            order: { id: after ? "ASC" : "DESC" },
            take: limit,
        }),
        database_1.GuildJoinRequest.count({ where: base }),
    ]);
    res.json({
        guild_join_requests: requests.map((request) => request.toJSON("moderator")),
        total,
        limit,
    });
});
router.patch("/", (0, middlewares_1.route)({ permission: "KICK_MEMBERS", requestBody: "GuildJoinRequestBulkActionSchema" }), async (req, res) => {
    const { guild_id } = req.params;
    const { action } = req.body;
    await (0, util_2.bulkActionJoinRequests)(guild_id, req.user_id, action);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map