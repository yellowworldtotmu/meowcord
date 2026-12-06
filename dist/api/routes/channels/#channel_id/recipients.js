"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const ConsentStatus = { UNSPECIFIED: 0, PENDING: 1, ACCEPTED: 2, REJECTED: 3 };
const ownRecipient = async (channel_id, user_id) => {
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    const recipient = channel.recipients?.find((r) => r.user_id === user_id);
    if (!recipient)
        throw util_2.DiscordApiErrors.UNKNOWN_CHANNEL;
    return { channel, recipient };
};
const requestState = (recipient) => ({
    is_message_request: !!recipient.message_request_timestamp,
    is_message_request_timestamp: recipient.message_request_timestamp?.toISOString() ?? null,
    is_spam: false,
});
router.put("/@me", (0, middlewares_1.route)({
    responses: {
        204: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const { channel, recipient } = await ownRecipient(channel_id, req.user_id);
    const consent = Number(req.body?.consent_status ?? ConsentStatus.ACCEPTED);
    if (consent === ConsentStatus.ACCEPTED || consent === ConsentStatus.UNSPECIFIED)
        recipient.message_request_timestamp = null;
    else if (consent === ConsentStatus.PENDING)
        recipient.message_request_timestamp ??= new Date();
    recipient.closed = false;
    await recipient.save();
    await (0, util_2.emitEvent)({
        event: "CHANNEL_UPDATE",
        data: { ...(await util_2.DmChannelDTO.from(channel, [req.user_id])), ...requestState(recipient) },
        user_id: req.user_id,
    });
    return res.sendStatus(204);
});
router.delete("/@me", (0, middlewares_1.route)({
    responses: {
        204: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const { channel, recipient } = await ownRecipient(channel_id, req.user_id);
    if (channel.type === schemas_1.ChannelType.GROUP_DM) {
        await database_1.Channel.removeRecipientFromChannel(channel, req.user_id);
        return res.sendStatus(204);
    }
    recipient.closed = true;
    recipient.message_request_timestamp = null;
    await recipient.save();
    await (0, util_2.emitEvent)({
        event: "CHANNEL_DELETE",
        data: await util_2.DmChannelDTO.from(channel, [req.user_id]),
        user_id: req.user_id,
    });
    return res.sendStatus(204);
});
router.put("/:user_id", (0, middlewares_1.route)({
    responses: {
        201: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id, user_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    if (!channel.recipients || channel.recipients.length == 0 || channel.recipients.filter((r) => r.user_id == req.user_id).length == 0) {
        throw util_2.DiscordApiErrors.UNKNOWN_CHANNEL; // TODO: is this the right error
    }
    const added = await database_1.User.findOne({ where: { id: user_id }, select: { id: true, federated_instance: true } });
    if (added?.federated_instance && (channel.e2ee_enabled_at || channel.type !== schemas_1.ChannelType.GROUP_DM)) {
        const devices = await (0, util_1.e2eeDevicesOf)([user_id], { channel_id, force: true });
        if (!devices.some((device) => device.status === "active"))
            return res.status(400).json({ code: util_1.E2eeErrors.RECIPIENT_NO_DEVICES.code, message: util_1.E2eeErrors.RECIPIENT_NO_DEVICES.message, user_ids: [user_id] });
    }
    const members = channel.recipients?.map((r) => r.user_id) ?? [];
    if (channel.type === schemas_1.ChannelType.GROUP_DM && members.includes(user_id))
        throw util_2.DiscordApiErrors.INVALID_RECIPIENT;
    const others = members.filter((id) => id !== user_id);
    const blocked = await database_1.Relationship.blockedAmong(user_id, others);
    if (blocked.size)
        throw util_2.DiscordApiErrors.CANNOT_MESSAGE_USER;
    const { maxGroupDmRecipients, maxStaffGroupDmRecipients } = util_2.Config.get().limits.channel;
    const limit = req.rights?.has("BYPASS_RATE_LIMITS") ? Math.max(maxGroupDmRecipients, maxStaffGroupDmRecipients ?? 0) : maxGroupDmRecipients;
    const recipients = [...new Set([...members, user_id])];
    if (recipients.length > limit)
        throw util_2.DiscordApiErrors.MAXIMUM_NUMBER_OF_RECIPIENTS_REACHED.withParams(String(limit));
    if (!req.user_bot && user_id !== req.user_id) {
        await (0, util_1.checkContactSpam)({ user_id: req.user_id, target_id: user_id, kind: "dm", rights: req.rights, federated: !!req.user?.federated_instance, account: req.user });
        await (0, util_1.enforceQuarantineDm)({ user_id: req.user_id, federated: !!req.user?.federated_instance, rights: req.rights });
    }
    if (channel.type !== schemas_1.ChannelType.GROUP_DM) {
        const new_channel = await database_1.Channel.createDMChannel(recipients, req.user_id);
        return res.status(201).json(new_channel);
    }
    else {
        channel.recipients?.push(database_1.Recipient.create({ channel_id: channel_id, user_id: user_id }));
        await channel.save();
        await (0, util_2.emitEvent)({
            event: "CHANNEL_CREATE",
            data: await util_2.DmChannelDTO.from(channel, [user_id]),
            user_id: user_id,
        });
        await (0, util_2.emitEvent)({
            event: "CHANNEL_RECIPIENT_ADD",
            data: {
                channel_id: channel_id,
                user: (await database_1.User.findOneOrFail({
                    where: { id: user_id },
                    select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])), //TODO: cleanup
                })).toPublicUser(),
            },
            channel_id: channel_id,
        });
        await database_1.Channel.sendSystemMessage(channel, req.user_id, schemas_1.MessageType.RECIPIENT_ADD, {
            mention_ids: [user_id],
        });
        return res.sendStatus(204);
    }
});
router.delete("/:user_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id, user_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    if (!(channel.type === schemas_1.ChannelType.GROUP_DM && (channel.owner_id === req.user_id || user_id === req.user_id)))
        throw util_2.DiscordApiErrors.MISSING_PERMISSIONS;
    if (!channel.recipients?.map((r) => r.user_id).includes(user_id)) {
        throw util_2.DiscordApiErrors.INVALID_RECIPIENT; //TODO is this the right error?
    }
    await database_1.Channel.removeRecipientFromChannel(channel, user_id, req.user_id);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=recipients.js.map