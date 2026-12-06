"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivateCalls = void 0;
const Sql_1 = require("@spacebar/database/Sql");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util/util");
const DmChannelDTO_1 = require("../../util/dtos/DmChannelDTO");
const Channel_1 = require("../entities/Channel");
const Message_1 = require("../entities/Message");
const Recipient_1 = require("../entities/Recipient");
const Relationship_1 = require("../entities/Relationship");
const VoiceState_1 = require("../entities/VoiceState");
const RING_TIMEOUT = 60_000;
const rings = new Map();
const queues = new Map();
const serial = (channelId, fn) => {
    const run = (queues.get(channelId) ?? Promise.resolve()).then(fn, fn);
    const tail = run.catch(() => undefined);
    queues.set(channelId, tail);
    tail.then(() => queues.get(channelId) === tail && queues.delete(channelId));
    return run;
};
class PrivateCalls {
    static async endStaleCalls() {
        await Message_1.Message.createQueryBuilder()
            .update()
            .set({
            call: () => (0, Sql_1.isSqlite)()
                ? `json_set("call", '$.ended_timestamp', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
                : `jsonb_set("call", '{ended_timestamp}', to_jsonb(to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))`,
        })
            .where(`"type" = ${schemas_1.MessageType.CALL} AND "call" IS NOT NULL AND ("call"->>'ended_timestamp') IS NULL AND "channel_id" NOT IN (SELECT "id" FROM "channels" WHERE "federated_instance" IS NOT NULL)`)
            .execute();
    }
    static region() {
        const { regions } = util_1.Config.get();
        return regions.available.find((region) => region.id === regions.default)?.id ?? regions.default;
    }
    static voiceStates(channelId) {
        return VoiceState_1.VoiceState.find({ where: { channel_id: channelId, guild_id: (0, typeorm_1.IsNull)() } });
    }
    static async activeMessage(channelId) {
        const message = await Message_1.Message.findOne({
            where: { channel_id: channelId, type: schemas_1.MessageType.CALL },
            order: { id: "DESC" },
            relations: { author: true },
        });
        return message?.call && message.call.ended_timestamp === null ? message : null;
    }
    static ringing(channelId) {
        return [...(rings.get(channelId)?.keys() ?? [])];
    }
    static payload(channelId, message) {
        const ringing = PrivateCalls.ringing(channelId);
        return {
            channel_id: channelId,
            message_id: message.id,
            region: PrivateCalls.region(),
            ringing,
            ongoing_rings: Object.fromEntries(ringing.map((id) => [id, {}])),
        };
    }
    static async createPayload(channelId) {
        const message = await PrivateCalls.activeMessage(channelId);
        if (!message)
            return null;
        const states = await PrivateCalls.voiceStates(channelId);
        if (!states.length)
            return null;
        return {
            ...PrivateCalls.payload(channelId, message),
            voice_states: states.map((state) => state.toPublicVoiceState()),
            embedded_activities: [],
        };
    }
    static async updateMessage(message) {
        await message.save();
        await (0, util_1.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id: message.channel_id,
            data: message.toJSON(),
        });
    }
    static async activeFor(userId) {
        const channelIds = (await Recipient_1.Recipient.find({
            where: { user_id: userId, closed: false },
            select: { channel_id: true },
        })).map((r) => r.channel_id);
        if (!channelIds.length)
            return [];
        const states = await VoiceState_1.VoiceState.find({
            where: channelIds.map((channel_id) => ({ channel_id, guild_id: (0, typeorm_1.IsNull)() })),
            select: { channel_id: true },
        });
        const payloads = await Promise.all([...new Set(states.map((state) => state.channel_id))].map((channelId) => util_1.FederatedVoice.remoteCall(channelId) ?? PrivateCalls.createPayload(channelId)));
        return payloads.filter((payload) => payload !== null);
    }
    static async reopenForRecipients(channelId) {
        const closed = await Recipient_1.Recipient.find({ where: { channel_id: channelId, closed: true } });
        if (!closed.length)
            return;
        const channel = await Channel_1.Channel.findOne({
            where: { id: channelId },
            relations: { recipients: true },
        });
        if (!channel)
            return;
        const dto = await DmChannelDTO_1.DmChannelDTO.from(channel);
        for (const recipient of closed) {
            await Recipient_1.Recipient.update({ id: recipient.id }, { closed: false });
            await (0, util_1.emitEvent)({
                event: "CHANNEL_CREATE",
                user_id: recipient.user_id,
                data: dto.excludedRecipients([recipient.user_id]),
            });
        }
    }
    static join(channelId, userId) {
        return serial(channelId, () => PrivateCalls.joinNow(channelId, userId));
    }
    static async joinNow(channelId, userId) {
        const existing = await PrivateCalls.activeMessage(channelId);
        if (existing) {
            if (!existing.call.participants.includes(userId)) {
                existing.call = {
                    ...existing.call,
                    participants: [...existing.call.participants, userId],
                };
                await PrivateCalls.updateMessage(existing);
            }
            await PrivateCalls.stopRinging(channelId, [userId]);
            return;
        }
        await PrivateCalls.reopenForRecipients(channelId);
        const message = Message_1.Message.create({
            type: schemas_1.MessageType.CALL,
            channel_id: channelId,
            author_id: userId,
            content: "",
            timestamp: new Date(),
            call: { participants: [userId], ended_timestamp: null },
            attachments: [],
            embeds: [],
            reactions: [],
            sticker_items: [],
            mentions: [],
            mention_channels: [],
            mention_roles: [],
            mention_everyone: false,
        });
        await message.insert();
        const saved = await Message_1.Message.findOneOrFail({
            where: { id: message.id },
            relations: { author: true },
        });
        await Channel_1.Channel.advanceLastMessage(channelId, saved.id);
        await (0, util_1.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id: channelId,
            data: saved.toJSON(),
        });
        const payload = await PrivateCalls.createPayload(channelId);
        if (payload)
            await (0, util_1.emitEvent)({
                event: "CALL_CREATE",
                channel_id: channelId,
                data: payload,
            });
    }
    static leave(channelId) {
        return serial(channelId, () => PrivateCalls.leaveNow(channelId));
    }
    static async leaveNow(channelId) {
        if ((await PrivateCalls.voiceStates(channelId)).length)
            return;
        for (const timer of rings.get(channelId)?.values() ?? [])
            clearTimeout(timer);
        rings.delete(channelId);
        const message = await PrivateCalls.activeMessage(channelId);
        if (message) {
            message.call = { ...message.call, ended_timestamp: new Date().toISOString() };
            await PrivateCalls.updateMessage(message);
        }
        await (0, util_1.emitEvent)({
            event: "CALL_DELETE",
            channel_id: channelId,
            data: { channel_id: channelId },
        });
    }
    static async update(channelId) {
        const message = await PrivateCalls.activeMessage(channelId);
        if (message)
            await (0, util_1.emitEvent)({
                event: "CALL_UPDATE",
                channel_id: channelId,
                data: PrivateCalls.payload(channelId, message),
            });
    }
    static async ring(channelId, ringerId, recipients) {
        if (!(await PrivateCalls.activeMessage(channelId)))
            return;
        const inCall = new Set((await PrivateCalls.voiceStates(channelId)).map((state) => state.user_id));
        const members = (await Recipient_1.Recipient.find({ where: { channel_id: channelId } })).map((recipient) => recipient.user_id);
        const candidates = members.filter((id) => id !== ringerId && !inCall.has(id) && (!recipients?.length || recipients.includes(id)));
        // nobody rings someone who blocked them, or someone they blocked
        const blocked = await Relationship_1.Relationship.blockedAmong(ringerId, candidates);
        const targets = candidates.filter((id) => !blocked.has(id));
        if (!targets.length)
            return;
        let channelRings = rings.get(channelId);
        if (!channelRings)
            rings.set(channelId, (channelRings = new Map()));
        for (const id of targets) {
            clearTimeout(channelRings.get(id));
            channelRings.set(id, setTimeout(() => PrivateCalls.stopRinging(channelId, [id]), RING_TIMEOUT));
        }
        await PrivateCalls.update(channelId);
    }
    static async stopRinging(channelId, recipients) {
        const channelRings = rings.get(channelId);
        if (!channelRings)
            return;
        const targets = recipients?.length ? recipients : [...channelRings.keys()];
        let changed = false;
        for (const id of targets) {
            if (!channelRings.has(id))
                continue;
            clearTimeout(channelRings.get(id));
            channelRings.delete(id);
            changed = true;
        }
        if (!channelRings.size)
            rings.delete(channelId);
        if (changed)
            await PrivateCalls.update(channelId);
    }
}
exports.PrivateCalls = PrivateCalls;
//# sourceMappingURL=PrivateCalls.js.map