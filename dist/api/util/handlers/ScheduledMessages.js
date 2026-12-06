"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCHEDULED_MESSAGE_MAX_DELAY_MS = exports.SCHEDULED_MESSAGE_MIN_DELAY_MS = void 0;
exports.validateScheduledSendAt = validateScheduledSendAt;
exports.validateScheduledContent = validateScheduledContent;
exports.scheduledMessageJSON = scheduledMessageJSON;
exports.sendScheduledMessage = sendScheduledMessage;
exports.dispatchScheduledMessage = dispatchScheduledMessage;
exports.sendDueScheduledMessages = sendDueScheduledMessages;
exports.startScheduledMessageSender = startScheduledMessageSender;
const Sql_1 = require("@spacebar/database/Sql");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const DirectMessage_1 = require("./DirectMessage");
const UserMessage_1 = require("./UserMessage");
const automod_1 = require("../utility/automod");
const ScheduledMessageDispatch_1 = require("./ScheduledMessageDispatch");
const FieldCaps_1 = require("@spacebar/api/util/handlers/FieldCaps");
exports.SCHEDULED_MESSAGE_MIN_DELAY_MS = 600_000;
exports.SCHEDULED_MESSAGE_MAX_DELAY_MS = 691_200_000;
function validateScheduledSendAt(raw) {
    const send_at = new Date(String(raw));
    const delay = send_at.getTime() - Date.now();
    if (Number.isNaN(delay) || delay < exports.SCHEDULED_MESSAGE_MIN_DELAY_MS - 60_000 || delay > exports.SCHEDULED_MESSAGE_MAX_DELAY_MS + 60_000)
        throw (0, util_1.FieldErrors)({
            scheduled_timestamp: {
                code: "BASE_TYPE_INVALID",
                message: "Scheduled messages must be sent between 10 minutes and 8 days from now.",
            },
        });
    return send_at;
}
function validateScheduledContent(payload) {
    const capErrors = (0, FieldCaps_1.scheduledMessageErrors)(payload);
    if (Object.keys(capErrors).length)
        throw (0, util_1.FieldErrors)(capErrors);
    const { maxCharacters } = util_1.Config.get().limits.message;
    if ((payload.content?.length ?? 0) > maxCharacters)
        throw (0, util_1.FieldErrors)({
            content: {
                code: "BASE_TYPE_MAX_LENGTH",
                message: `Must be ${maxCharacters} or fewer in length.`,
            },
        });
    if (!payload.content?.trim() && !payload.attachments?.length && !payload.sticker_ids?.length && !payload.poll)
        throw util_1.DiscordApiErrors.CANNOT_SEND_EMPTY_MESSAGE;
}
function scheduledMessageJSON(scheduled, author, guild_id) {
    const { payload } = scheduled;
    const send_at = scheduled.send_at.toISOString();
    const reply = !!payload.message_reference?.message_id;
    return {
        user_id: scheduled.user_id,
        scheduled_message_id: scheduled.id,
        send_at_timestamp: send_at,
        state: scheduled.state,
        create_args: {
            channel_id: scheduled.channel_id,
            content: payload.content ?? "",
            type: reply ? schemas_1.MessageType.REPLY : schemas_1.MessageType.DEFAULT,
            flags: payload.flags ?? 0,
            message_reference: payload.message_reference ?? null,
        },
        attachment_uploads: (payload.attachments ?? []).map(({ filename, uploaded_filename, description, title }) => ({
            filename,
            uploaded_filename,
            description,
            title,
        })),
        message_preview: {
            id: scheduled.id,
            channel_id: scheduled.channel_id,
            guild_id: guild_id ?? undefined,
            author: author.toPublicUser(),
            content: payload.content ?? "",
            type: reply ? schemas_1.MessageType.REPLY : schemas_1.MessageType.DEFAULT,
            flags: payload.flags ?? 0,
            timestamp: send_at,
            edited_timestamp: null,
            tts: false,
            pinned: false,
            mention_everyone: false,
            mentions: [],
            mention_roles: [],
            attachments: (payload.attachments ?? []).map((attachment, index) => ({
                id: `${index}`,
                filename: attachment.filename,
                size: 0,
                url: "",
                proxy_url: "",
                description: attachment.description,
            })),
            embeds: [],
            components: [],
            sticker_items: [],
            message_reference: payload.message_reference ?? undefined,
            poll: payload.poll ?? undefined,
        },
    };
}
async function sendScheduledMessage(scheduled) {
    const user = await database_1.User.findOne({ where: { id: scheduled.user_id } });
    if (!user)
        return database_1.ScheduledMessageState.ERROR_USER_NOT_FOUND;
    const channel = await database_1.Channel.findOne({
        where: { id: scheduled.channel_id },
        relations: { recipients: { user: true } },
    });
    if (!channel)
        return database_1.ScheduledMessageState.ERROR_CHANNEL_NOT_FOUND;
    try {
        const permission = await (0, util_1.getPermission)(user.id, channel.guild_id ?? undefined, channel);
        permission.hasThrow("VIEW_CHANNEL");
        permission.hasThrow(channel.isThread() ? "SEND_MESSAGES_IN_THREADS" : "SEND_MESSAGES");
        if (!(await (0, util_1.getRights)(user.id)).has("SEND_MESSAGES"))
            return database_1.ScheduledMessageState.ERROR_USER_CANNOT_USE_SCHEDULED_MESSAGES;
        if (!channel.isWritable())
            return database_1.ScheduledMessageState.ERROR_CHANNEL_NOT_FOUND;
        await (0, DirectMessage_1.assertCanSendDirectMessage)(channel, user.id);
        if (channel.guild_id)
            await (0, automod_1.checkAutomod)({
                guild_id: channel.guild_id,
                channel,
                user_id: user.id,
                content: scheduled.payload.content,
                permission,
            });
        const message_id = scheduled.message_id ? String(scheduled.message_id) : util_1.Snowflake.generate();
        if (await database_1.Message.existsBy({ id: message_id }))
            return null;
        const body = { ...scheduled.payload };
        await (0, UserMessage_1.publishUserMessage)({
            channel,
            user_id: user.id,
            body,
            message_id,
            attachments: (scheduled.payload.attachments ?? []),
            permission,
        });
        return null;
    }
    catch (error) {
        console.error(`[ScheduledMessages] failed to send ${scheduled.id}`, error);
        return database_1.ScheduledMessageState.ERROR_SEND_FAILED;
    }
}
async function dispatchScheduledMessage(scheduled, onlyDue = false) {
    const database = (0, database_1.getDatabase)();
    return (0, ScheduledMessageDispatch_1.dispatchClaimedScheduledMessage)((sql, parameters) => database.query(sql, parameters), scheduled.id, sendScheduledMessage, onlyDue, util_1.Snowflake.generate());
}
let stopping = false;
let workerTimer;
let sendingDue;
function sendDueScheduledMessages(until = Infinity) {
    if (stopping)
        return sendingDue ?? Promise.resolve();
    if (sendingDue)
        return sendingDue;
    sendingDue = (async () => {
        const due = await database_1.ScheduledMessage.createQueryBuilder("scheduled")
            .select("scheduled.id")
            .where("scheduled.state = :state", { state: database_1.ScheduledMessageState.SCHEDULED })
            .andWhere(`scheduled.send_at <= ${(0, Sql_1.sqlNow)()}`)
            .andWhere(`(scheduled.claim_until IS NULL OR scheduled.claim_until <= ${(0, Sql_1.sqlNow)()})`)
            .orderBy("scheduled.send_at", "ASC")
            .addOrderBy("scheduled.id", "ASC")
            .take(100)
            .getMany();
        for (const scheduled of due) {
            if (stopping || Date.now() >= until)
                break;
            await dispatchScheduledMessage(scheduled, true).catch((error) => console.error(`[ScheduledMessages] dispatch failed for ${scheduled.id}`, error));
        }
    })().finally(() => {
        sendingDue = undefined;
    });
    return sendingDue;
}
function startScheduledMessageSender() {
    if (workerTimer || stopping)
        return workerTimer;
    const run = () => sendDueScheduledMessages().catch((error) => console.error("[ScheduledMessages] sender failed", error));
    const initial = setTimeout(run, 5_000);
    workerTimer = setInterval(run, 15_000);
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearTimeout(initial);
        clearInterval(workerTimer);
        await Promise.allSettled(sendingDue ? [sendingDue] : []);
    });
    return workerTimer;
}
//# sourceMappingURL=ScheduledMessages.js.map