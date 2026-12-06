"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_2 = require("@spacebar/api/util");
const announcements_1 = require("@spacebar/api/util/utility/announcements");
const officialConversations_1 = require("@spacebar/api/util/utility/officialConversations");
const systemEncryption_1 = require("@spacebar/api/util/utility/systemEncryption");
const router = (0, express_1.Router)({ mergeParams: true });
async function target(userId) {
    if (!/^\d{1,20}$/.test(userId))
        throw new HTTPError_1.HTTPError("Choose a valid user ID", 400);
    const user = await database_1.User.findOne({
        where: { id: userId, deleted: false, bot: false, system: false },
        select: { id: true, username: true, global_name: true, discriminator: true, avatar: true },
    });
    if (!user)
        throw new HTTPError_1.HTTPError("User not found", 404);
    return user;
}
async function conversation(userId, officialId) {
    return database_1.Channel.createQueryBuilder("channel")
        .innerJoin(database_1.Recipient, "official", "official.channel_id = channel.id AND official.user_id = :officialId", { officialId })
        .innerJoin(database_1.Recipient, "peer", "peer.channel_id = channel.id AND peer.user_id = :userId", {
        userId,
    })
        .where("channel.type = :type AND channel.guild_id IS NULL", { type: schemas_1.ChannelType.DM })
        .andWhere("NOT EXISTS (SELECT 1 FROM recipients extra WHERE extra.channel_id = channel.id AND extra.user_id NOT IN (:officialId, :userId))", { officialId, userId })
        .orderBy("channel.id", "ASC")
        .getOne();
}
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Read the official account's conversation with one user",
}), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const user = await target(req.params.user_id);
    const official = await (0, util_2.getSystemAccount)("official");
    const channel = await conversation(user.id, official.id);
    const before = req.query.before;
    if (before !== undefined && (typeof before !== "string" || !/^\d{1,20}$/.test(before)))
        throw new HTTPError_1.HTTPError("Invalid message cursor", 400);
    const query = database_1.Message.createQueryBuilder("message").where("message.channel_id = :channelId", { channelId: channel?.id }).orderBy("message.id", "DESC").take(21);
    if (before)
        query.andWhere("message.id < :before", { before });
    const found = channel ? await query.getMany() : [];
    const rows = found.slice(0, 20);
    const encryptedRows = rows.filter((message) => message.encrypted);
    const decrypted = await (0, officialConversations_1.decryptOfficialMessages)(encryptedRows);
    const payloads = new Map(encryptedRows.map((message, index) => [message.id, decrypted[index]]));
    const messages = [];
    for (const message of rows) {
        try {
            const result = payloads.get(message.id);
            if (result?.status === "rejected")
                throw result.reason;
            const payload = result?.status === "fulfilled" ? result.value : { content: message.content ?? "" };
            messages.push({
                id: message.id,
                author_id: message.author_id,
                timestamp: message.timestamp,
                edited_timestamp: message.edited_timestamp ?? null,
                content: payload.content,
                readable: true,
                attachments: (payload.attachments ?? []).map((file) => ({
                    filename: typeof file.filename === "string" ? file.filename : "Attachment",
                    size: Number(file.size) || 0,
                })),
            });
        }
        catch {
            messages.push({
                id: message.id,
                author_id: message.author_id,
                timestamp: message.timestamp,
                content: "",
                readable: false,
                attachments: [],
            });
        }
    }
    res.json({
        official: (0, announcements_1.serializeOfficial)(official),
        user: (0, announcements_1.serializeOfficial)(user),
        channel_id: channel?.id ?? null,
        messages: messages.reverse(),
        has_more: found.length > 20,
        before: rows.at(-1)?.id ?? null,
        max_characters: Math.min(4000, util_1.Config.get().limits.message.maxCharacters),
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminOfficialMessageCreateSchema",
    description: "Send one encrypted DM as the official account",
}), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const user = await target(req.params.user_id);
    const body = req.body;
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const max = Math.min(4000, util_1.Config.get().limits.message.maxCharacters);
    if (!content || content.length > max)
        throw new HTTPError_1.HTTPError(`Enter a message between 1 and ${max} characters`, 400);
    const messageId = util_1.Snowflake.generate();
    const audit = await database_1.AuditLog.create({
        user_id: req.user_id,
        target_id: user.id,
        action_type: schemas_1.AuditLogEvents.ADMIN_OFFICIAL_MESSAGE_SEND,
        changes: [],
        options: { message_id: messageId },
    }).save();
    try {
        const message = await (0, util_2.sendSystemDM)("official", user.id, { content, id: messageId });
        res.status(201).json({ id: message.id, channel_id: message.channel_id, timestamp: message.timestamp });
    }
    catch (error) {
        if (!(await database_1.Message.exists({ where: { id: messageId } })))
            await audit.remove();
        if (error instanceof systemEncryption_1.SystemRecipientNotReady)
            throw new HTTPError_1.HTTPError("This user has not finished setting up private chat. Ask them to sign in and unlock their browser, then retry.", 409);
        throw error;
    }
});
exports.default = router;
//# sourceMappingURL=index.js.map