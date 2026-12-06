"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "APIDMChannelArray",
        },
    },
}), async (req, res) => {
    const recipients = await database_1.Recipient.find({
        where: { user_id: req.user_id, closed: false },
        relations: { channel: { recipients: true } },
    });
    const userIds = [...new Set(recipients.flatMap((r) => r.channel.recipients?.map((x) => x.user_id) ?? []))].filter((id) => id !== req.user_id);
    const users = new Map((userIds.length ? await util_2.DmChannelDTO.users(userIds) : []).map((u) => [u.id, u]));
    res.json(await Promise.all(recipients.map(async (r) => ({
        ...(await util_2.DmChannelDTO.from(r.channel, [req.user_id], undefined, users)),
        is_spam: false,
        is_message_request: !!r.message_request_timestamp,
        is_message_request_timestamp: r.message_request_timestamp?.toISOString() ?? null,
        ...(r.channel.type === schemas_1.ChannelType.GROUP_DM && { blocked_user_warning_dismissed: !!r.blocked_user_warning_dismissed }),
    }))));
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "DmChannelCreateSchema",
    responses: {
        200: {
            body: "DmChannelDTO",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const targets = body.recipients || (body.recipient_id ? [body.recipient_id] : []);
    // the creator is in the group too
    const { maxGroupDmRecipients, maxStaffGroupDmRecipients } = util_2.Config.get().limits.channel;
    const maxOthers = (req.rights?.has("BYPASS_RATE_LIMITS") ? Math.max(maxGroupDmRecipients, maxStaffGroupDmRecipients ?? 0) : maxGroupDmRecipients) - 1;
    if (new Set(targets.filter((id) => id !== req.user_id)).size > maxOthers)
        throw (0, util_2.FieldErrors)({
            recipients: {
                code: "BASE_TYPE_MAX_LENGTH",
                message: `Must be ${maxOthers} or fewer in length.`,
            },
        });
    // nobody can start a group with someone who blocked them or whom they blocked
    const others = [...new Set(targets.filter((id) => id !== req.user_id))];
    if (others.length > 1 && (await database_1.Relationship.blockedAmong(req.user_id, others)).size)
        throw util_2.DiscordApiErrors.CANNOT_MESSAGE_USER;
    const other = targets.length === 1 && targets[0] !== req.user_id ? targets[0] : null;
    if (other && !req.user_bot) {
        const [friends, existing, paused] = await Promise.all([
            database_1.Relationship.exists({
                where: { from_id: req.user_id, to_id: other, type: schemas_1.RelationshipType.FRIEND },
            }),
            database_1.Recipient.query(`SELECT 1 FROM recipients a INNER JOIN recipients b ON a.channel_id = b.channel_id INNER JOIN channels c ON c.id = a.channel_id WHERE a.user_id = $1 AND b.user_id = $2 AND c.type = $3 LIMIT 1`, [req.user_id, other, schemas_1.ChannelType.DM]),
            database_1.Guild.query(`SELECT g.id FROM guilds g INNER JOIN members a ON a.guild_id = g.id AND a.id = $1 INNER JOIN members b ON b.guild_id = g.id AND b.id = $2 WHERE ${(0, Sql_1.isSqlite)() ? "datetime(g.incidents_data ->> 'dms_disabled_until') > datetime('now')" : "(g.incidents_data ->> 'dms_disabled_until')::timestamptz > now()"}`, [req.user_id, other]),
        ]);
        if (!friends && !existing.length)
            for (const { id } of paused) {
                const permission = await (0, util_2.getPermission)(req.user_id, `${id}`);
                if (!permission.has("KICK_MEMBERS") && !permission.has("BAN_MEMBERS") && !permission.has("MODERATE_MEMBERS") && !permission.has("MANAGE_GUILD"))
                    throw new HTTPError_1.HTTPError("Direct messages between members of this server are paused.", 403);
            }
        if (!friends && !existing.length) {
            await (0, util_1.checkContactSpam)({ user_id: req.user_id, target_id: other, kind: "dm", rights: req.rights, federated: !!req.user?.federated_instance, account: req.user });
            await (0, util_1.enforceQuarantineDm)({ user_id: req.user_id, federated: !!req.user?.federated_instance, rights: req.rights });
        }
    }
    else if (others.length > 1 && !req.user_bot) {
        for (const target of others)
            await (0, util_1.checkContactSpam)({ user_id: req.user_id, target_id: target, kind: "dm", rights: req.rights, federated: !!req.user?.federated_instance, account: req.user });
        await (0, util_1.enforceQuarantineDm)({ user_id: req.user_id, federated: !!req.user?.federated_instance, rights: req.rights });
    }
    res.json(await database_1.Channel.createDMChannel(body.recipients || (body.recipient_id ? [body.recipient_id] : []), req.user_id, body.name));
});
router.post("/bulk-leave", (0, middlewares_1.route)({
    requestBody: "BulkLeaveGroupDmsSchema",
    responses: {
        204: {},
        400: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const channel_ids = [...new Set(req.body.channel_ids)].filter((id) => /^\d{1,20}$/.test(id));
    const memberships = channel_ids.length
        ? await database_1.Recipient.find({
            where: { user_id: req.user_id, channel_id: (0, typeorm_1.In)(channel_ids) },
            select: { channel_id: true },
        })
        : [];
    const channels = memberships.length
        ? await database_1.Channel.find({
            where: { id: (0, typeorm_1.In)(memberships.map((recipient) => recipient.channel_id)), type: schemas_1.ChannelType.GROUP_DM },
            relations: { recipients: true },
        })
        : [];
    for (const channel of channels)
        await database_1.Channel.removeRecipientFromChannel(channel, req.user_id, req.user_id, true);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=channels.js.map