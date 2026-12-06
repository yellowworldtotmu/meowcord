"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceChannels = void 0;
const node_crypto_1 = require("node:crypto");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util/util");
const Channel_1 = require("../entities/Channel");
const Member_1 = require("../entities/Member");
const VoiceState_1 = require("../entities/VoiceState");
const PrivateCalls_1 = require("./PrivateCalls");
const StreamPreviews_1 = require("./StreamPreviews");
const StageInstances_1 = require("./StageInstances");
const ScheduledEvents_1 = require("./ScheduledEvents");
const ActivityInstances_1 = require("./ActivityInstances");
const GuildInsights_1 = require("../insights/GuildInsights");
class VoiceChannels {
    static async startTime(channelId) {
        const row = await VoiceState_1.VoiceState.createQueryBuilder("voice_state")
            .select("MIN(voice_state.connected_at)", "start")
            .addSelect("COUNT(*)", "count")
            .where("voice_state.channel_id = :channelId", { channelId })
            .getRawOne();
        if (!row || Number(row.count) === 0)
            return null;
        return row.start != null ? Number(row.start) : Math.floor(Date.now() / 1000);
    }
    static async occupancyChanged(guildId, channelId, userId, joined, connectedAt) {
        if (!channelId)
            return;
        if (joined)
            GuildInsights_1.GuildInsights.voiceJoined(guildId, channelId, userId);
        else
            GuildInsights_1.GuildInsights.voiceLeft(guildId, channelId, connectedAt);
        if (!joined) {
            await StreamPreviews_1.GoLiveStreams.end(userId);
            await ActivityInstances_1.ActivityInstances.userLeftChannel(channelId, userId);
        }
        if (!guildId)
            return joined ? PrivateCalls_1.PrivateCalls.join(channelId, userId) : PrivateCalls_1.PrivateCalls.leave(channelId);
        const voiceStartTime = await VoiceChannels.startTime(channelId);
        await (0, util_1.emitEvent)({
            event: "VOICE_CHANNEL_START_TIME_UPDATE",
            guild_id: guildId,
            data: { id: channelId, guild_id: guildId, voice_start_time: voiceStartTime },
        });
        if (voiceStartTime !== null)
            return StageInstances_1.StageInstances.speakersChanged(channelId);
        await StageInstances_1.StageInstances.delete(channelId);
        await ScheduledEvents_1.ScheduledEvents.channelEnded(channelId);
        const channel = await Channel_1.Channel.findOne({
            where: { id: channelId },
            select: { id: true, status: true },
        });
        if (!channel?.status)
            return;
        await Channel_1.Channel.update({ id: channelId }, { status: null });
        await (0, util_1.emitEvent)({
            event: "VOICE_CHANNEL_STATUS_UPDATE",
            guild_id: guildId,
            data: { id: channelId, guild_id: guildId, status: null },
        });
    }
    static async publish(voiceState, extra = {}) {
        const member = await Member_1.Member.findOne({
            where: { id: voiceState.user_id, guild_id: voiceState.guild_id },
            relations: { user: true, roles: true },
        });
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            guild_id: voiceState.guild_id,
            data: { ...voiceState.toPublicVoiceState(), ...extra, member: member?.toPublicMember() },
        });
    }
    static async setServerMute(guildId, userId, changes) {
        const voiceState = await VoiceState_1.VoiceState.findOne({ where: { user_id: userId, guild_id: guildId } });
        if (!voiceState?.channel_id)
            return;
        if (changes.mute !== undefined)
            voiceState.mute = changes.mute;
        if (changes.deaf !== undefined)
            voiceState.deaf = changes.deaf;
        await voiceState.save();
        await VoiceChannels.publish(voiceState);
    }
    static async evict(guildId, channelId) {
        const voiceStates = await VoiceState_1.VoiceState.find({
            where: { guild_id: guildId, channel_id: channelId },
            select: { user_id: true },
        });
        for (const { user_id } of voiceStates)
            await VoiceChannels.move(guildId, user_id, null);
    }
    static async leaveCall(channelId, userId) {
        const voiceState = await VoiceState_1.VoiceState.findOne({ where: { user_id: userId, channel_id: channelId, guild_id: (0, typeorm_1.IsNull)() } });
        if (!voiceState)
            return false;
        const connectedAt = voiceState.connected_at;
        voiceState.channel_id = null;
        voiceState.self_stream = false;
        voiceState.self_video = false;
        voiceState.connected_at = null;
        await voiceState.save();
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            channel_id: channelId,
            data: { ...voiceState.toPublicVoiceState(), guild_id: null },
        });
        await VoiceChannels.occupancyChanged(null, channelId, userId, false, connectedAt);
        return true;
    }
    static async move(guildId, userId, channelId) {
        const voiceState = await VoiceState_1.VoiceState.findOne({ where: { user_id: userId, guild_id: guildId } });
        if (!voiceState?.channel_id || voiceState.channel_id === channelId)
            return false;
        const previousChannel = voiceState.channel_id;
        const connectedAt = voiceState.connected_at;
        if (!channelId) {
            voiceState.channel_id = null;
            voiceState.guild_id = null;
            voiceState.self_stream = false;
            voiceState.self_video = false;
            voiceState.connected_at = null;
            await voiceState.save();
            await VoiceChannels.publish(Object.assign(VoiceState_1.VoiceState.create({ ...voiceState }), { guild_id: guildId }), { channel_id: null });
            await VoiceChannels.occupancyChanged(guildId, previousChannel, userId, false, connectedAt);
            return true;
        }
        const target = await Channel_1.Channel.findOne({
            where: { id: channelId, guild_id: guildId },
            select: { id: true, type: true },
        });
        if (!target || ![schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE].includes(target.type))
            return false;
        voiceState.channel_id = channelId;
        voiceState.connected_at = Math.floor(Date.now() / 1000);
        voiceState.suppress = target.type === schemas_1.ChannelType.GUILD_STAGE_VOICE;
        voiceState.self_stream = false;
        voiceState.token = (0, node_crypto_1.randomBytes)(8).toString("hex");
        await voiceState.save();
        await VoiceChannels.publish(voiceState);
        await VoiceChannels.occupancyChanged(guildId, previousChannel, userId, false, connectedAt);
        await VoiceChannels.occupancyChanged(guildId, channelId, userId, true);
        const { regions } = util_1.Config.get();
        const region = regions.available.find((r) => r.id === regions.default);
        if (region)
            await (0, util_1.emitEvent)({
                event: "VOICE_SERVER_UPDATE",
                user_id: userId,
                data: { token: voiceState.token, guild_id: guildId, endpoint: region.endpoint },
            });
        return true;
    }
}
exports.VoiceChannels = VoiceChannels;
//# sourceMappingURL=VoiceChannels.js.map