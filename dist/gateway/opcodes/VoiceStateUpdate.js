"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onVoiceStateUpdate = onVoiceStateUpdate;
exports.applyVoiceStateUpdate = applyVoiceStateUpdate;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const instanceOf_1 = require("./instanceOf");
const VOICE_TYPES = [schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE, schemas_1.ChannelType.DM, schemas_1.ChannelType.GROUP_DM];
async function awaitsVerification(userId) {
    if (!util_1.Config.get().login.requireVerification)
        return false;
    const user = await database_1.User.findOne({ where: { id: userId }, select: { id: true, bot: true, verified: true } });
    return !!user && (0, util_1.requiredAction)(user) !== null;
}
async function canJoin(userId, guildId, channelId, currentChannelId) {
    if (await awaitsVerification(userId))
        return null;
    const channel = await database_1.Channel.findOne({
        where: { id: channelId },
        select: { id: true, type: true, guild_id: true, user_limit: true, permission_overwrites: true },
    });
    if (!channel || !VOICE_TYPES.includes(channel.type))
        return null;
    if (!channel.guild_id) {
        const recipients = await database_1.Recipient.find({
            where: { channel_id: channelId },
            select: { user_id: true },
        });
        if (!recipients.some((x) => x.user_id === userId))
            return null;
        // no calls in a dm between people where one blocked the other
        const other = channel.type === schemas_1.ChannelType.DM ? recipients.find((x) => x.user_id !== userId)?.user_id : undefined;
        if (other && (await database_1.Relationship.isBlockedBetween(userId, other)))
            return null;
        return channel;
    }
    if (channel.guild_id !== guildId)
        return null;
    const permissions = await (0, util_1.getPermission)(userId, channel.guild_id, channelId);
    if (!permissions.has("VIEW_CHANNEL") || !permissions.has("CONNECT"))
        return null;
    if (channel.user_limit && currentChannelId !== channelId && !permissions.has("MOVE_MEMBERS")) {
        const count = await database_1.VoiceState.count({ where: { channel_id: channelId } });
        if (count >= channel.user_limit)
            return null;
    }
    return channel;
}
async function onVoiceStateUpdate(data) {
    instanceOf_1.check.call(this, schemas_1.VoiceStateUpdateSchema, data.d);
    const body = data.d;
    if (await util_1.FederatedVoice.relay(this.user_id, this.session_id, body))
        return;
    await applyVoiceStateUpdate(this.user_id, this.session_id, body);
}
async function applyVoiceStateUpdate(user_id, session_id, body) {
    const startTime = Date.now();
    const guildId = body.guild_id ?? undefined;
    const channelId = body.channel_id ?? undefined;
    let voiceState = await database_1.VoiceState.findOne({ where: { user_id } });
    if (voiceState && voiceState.session_id !== session_id && !channelId)
        return null;
    const previous = voiceState
        ? {
            guild_id: voiceState.guild_id,
            channel_id: voiceState.channel_id,
            connected_at: voiceState.connected_at,
        }
        : { guild_id: undefined, channel_id: undefined, connected_at: undefined };
    const channel = channelId ? await canJoin(user_id, guildId, channelId, previous.channel_id) : null;
    if (channelId && !channel)
        return null;
    const member = channel?.guild_id
        ? await database_1.Member.findOne({
            where: { id: user_id, guild_id: channel.guild_id },
            relations: { user: true, roles: true },
        })
        : null;
    const channelChanged = previous.channel_id !== (channelId ?? null) || (voiceState?.session_id !== session_id && !!channelId);
    if (previous.guild_id && previous.channel_id && channelChanged && voiceState && (!channelId || previous.guild_id !== channel?.guild_id)) {
        const previousMember = await database_1.Member.findOne({
            where: { id: user_id, guild_id: previous.guild_id },
            relations: { user: true, roles: true },
        });
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            data: {
                ...voiceState.toPublicVoiceState(),
                channel_id: null,
                self_stream: false,
                self_video: false,
                member: previousMember?.toPublicMember(),
            },
            guild_id: previous.guild_id,
        });
    }
    else if (!previous.guild_id && previous.channel_id && channelChanged && voiceState && previous.channel_id !== channelId) {
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            data: {
                ...voiceState.toPublicVoiceState(),
                channel_id: null,
                guild_id: null,
                self_stream: false,
                self_video: false,
            },
            channel_id: previous.channel_id,
        });
    }
    if (!voiceState)
        voiceState = database_1.VoiceState.create({
            user_id: user_id,
            deaf: false,
            mute: false,
            suppress: false,
            self_video: false,
        });
    if (voiceState.session_id !== session_id)
        voiceState.token = (0, gateway_1.genVoiceToken)();
    voiceState.session_id = session_id;
    voiceState.guild_id = (channel?.guild_id ?? null);
    voiceState.channel_id = (channelId ?? null);
    voiceState.self_mute = body.self_mute;
    voiceState.self_deaf = body.self_deaf;
    voiceState.self_video = !!channelId && !!body.self_video && (!channel?.guild_id || (await (0, util_1.getPermission)(user_id, channel.guild_id, channelId)).has("STREAM"));
    if (!channelId)
        voiceState.self_stream = false;
    if (channelChanged) {
        voiceState.connected_at = channelId ? Math.floor(Date.now() / 1000) : null;
        voiceState.mute = member?.mute ?? false;
        voiceState.deaf = member?.deaf ?? false;
        voiceState.suppress = channel?.type === schemas_1.ChannelType.GUILD_STAGE_VOICE;
        voiceState.request_to_speak_timestamp = null;
        voiceState.self_stream = false;
    }
    await voiceState.save();
    if (channelId) {
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            data: { ...voiceState.toPublicVoiceState(), member: member?.toPublicMember() },
            guild_id: channel?.guild_id ?? undefined,
            channel_id: channel?.guild_id ? undefined : channelId,
        });
    }
    else if (!previous.channel_id) {
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            data: voiceState.toPublicVoiceState(),
            user_id: user_id,
        });
    }
    if (channelChanged) {
        if (previous.channel_id)
            await database_1.VoiceChannels.occupancyChanged(previous.guild_id, previous.channel_id, user_id, false, previous.connected_at);
        if (channelId)
            await database_1.VoiceChannels.occupancyChanged(channel?.guild_id, channelId, user_id, true);
    }
    if (channelChanged && channelId) {
        const guild = channel?.guild_id ? await database_1.Guild.findOne({ where: { id: channel.guild_id }, select: { id: true, region: true } }) : null;
        const regions = util_1.Config.get().regions;
        const defaultRegion = regions.available.find((r) => r.id === regions.default);
        const guildRegion = (guild?.region ? regions.available.find((r) => r.id === guild.region) : undefined) ?? defaultRegion;
        if (!guildRegion)
            throw new Error("Unable to find suitable region due to misconfiguration of regions");
        await (0, util_1.emitEvent)({
            event: "VOICE_SERVER_UPDATE",
            data: {
                token: voiceState.token,
                guild_id: channel?.guild_id ?? null,
                channel_id: channel?.guild_id ? undefined : channelId,
                endpoint: guildRegion.endpoint,
            },
            user_id: user_id,
        });
    }
    console.log(`[Gateway/${user_id}] VOICE_STATE_UPDATE for user ${user_id} in channel ${voiceState.channel_id} in guild ${voiceState.guild_id} in ${Date.now() - startTime}ms`);
    return { ...voiceState.toPublicVoiceState(), guild_id: voiceState.guild_id ?? null };
}
util_1.FederatedVoice.setApplier(applyVoiceStateUpdate);
//# sourceMappingURL=VoiceStateUpdate.js.map