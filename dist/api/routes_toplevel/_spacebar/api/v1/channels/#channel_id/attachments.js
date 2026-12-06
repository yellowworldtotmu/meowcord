"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "AttachmentListResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        422: {
            body: "APIErrorResponse",
        },
    },
    query: {
        sort_order: {
            description: "Sort order for results",
            type: "string",
            values: ["asc", "desc"],
        },
        limit: {
            description: "Max. amount of items to return",
            type: "number",
            default: 50,
        },
        after: {
            description: "Get results after $ATTACHMENT_ID (depends on sort_order)",
            type: "string",
            default: "[start based on sort_order]",
        },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    let { sort_order, limit, after } = req.query;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    sort_order ??= "desc";
    limit ??= "50";
    after ??= sort_order == "asc" ? "0" : (BigInt(channel.last_message_id ?? "-1") + 1n).toString();
    if (typeof after !== "string" || !/^\d{1,20}$/.test(after))
        throw (0, util_1.FieldErrors)({ after: { message: "Must be a snowflake.", code: "NUMBER_TYPE_COERCE" } });
    const parsedLimit = Number(limit) || 50;
    if (parsedLimit < 1 || parsedLimit > 100)
        throw new HTTPError_1.HTTPError("limit must be between 1 and 100", 422);
    if (sort_order) {
        if (typeof sort_order != "string" || ["desc", "asc"].indexOf(sort_order) == -1)
            throw (0, util_1.FieldErrors)({
                sort_order: {
                    message: "Value must be one of ('desc', 'asc').",
                    code: "BASE_TYPE_CHOICES",
                },
            }); // todo this is wrong
    }
    const permissions = await (0, util_1.getPermission)(req.user_id, channel.guild_id, channel_id);
    permissions.hasThrow("VIEW_CHANNEL");
    if (!permissions.has("READ_MESSAGE_HISTORY"))
        return res.json({ items: [], total: 0 });
    const attCount = database_1.Attachment.count({ where: { channel_id: req.params.channel_id } });
    const atts = await database_1.Attachment.find({
        where: {
            channel_id: req.params.channel_id,
            id: (sort_order == "asc" ? typeorm_1.MoreThan : typeorm_1.LessThan)(after ?? "0"),
        },
        order: {
            id: sort_order,
        },
        take: parsedLimit,
    });
    return res.json({
        items: atts.map((x) => ({
            attachment: x.signUrls({
                userAgent: req.headers["user-agent"],
                ip: req.ip,
            }),
            message_reference: {
                message_id: x.message_id,
                channel_id: x.channel_id,
                guild_id: channel.guild_id,
            },
        })),
        total: await attCount,
    });
});
exports.default = router;
//# sourceMappingURL=attachments.js.map