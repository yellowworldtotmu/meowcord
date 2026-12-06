"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onStreamWatch = onStreamWatch;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const instanceOf_1 = require("./instanceOf");
async function onStreamWatch(data) {
    const startTime = Date.now();
    instanceOf_1.check.call(this, schemas_1.StreamWatchSchema, data.d);
    const body = data.d;
    if (await util_1.FederatedVoice.relayStream(this.user_id, this.session_id, "watch", { ...body }))
        return;
    let parsedKey;
    try {
        parsedKey = (0, gateway_1.parseStreamKey)(body.stream_key);
    }
    catch (e) {
        return (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            user_id: this.user_id,
            data: { stream_key: body.stream_key, unavailable: true, reason: "stream_ended" },
        });
    }
    const { type, channelId, guildId, userId } = parsedKey;
    const stream = await database_1.Stream.findOne({
        where: { channel_id: channelId, owner_id: userId },
        relations: { channel: true },
    });
    if (!stream)
        return (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            user_id: this.user_id,
            data: { stream_key: body.stream_key, unavailable: true, reason: "stream_ended" },
        });
    if (type === "guild" && stream.channel.guild_id != guildId)
        return (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            user_id: this.user_id,
            data: { stream_key: body.stream_key, unavailable: true, reason: "stream_ended" },
        });
    let allowed = false;
    if (stream.channel.guild_id) {
        if (await database_1.Member.exists({ where: { id: this.user_id, guild_id: stream.channel.guild_id } })) {
            const permission = await (0, util_1.getPermission)(this.user_id, stream.channel.guild_id, stream.channel_id);
            allowed = permission.has("VIEW_CHANNEL") && permission.has("CONNECT");
        }
    }
    else
        allowed = await database_1.Recipient.exists({ where: { channel_id: stream.channel_id, user_id: this.user_id } });
    if (!allowed)
        return (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            user_id: this.user_id,
            data: { stream_key: body.stream_key, unavailable: true, reason: "unauthorized" },
        });
    const regions = util_1.Config.get().regions;
    const guildRegion = regions.available.find((r) => r.endpoint === stream.endpoint);
    if (!guildRegion)
        return (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            user_id: this.user_id,
            data: { stream_key: body.stream_key, unavailable: true, reason: "stream_ended" },
        });
    const streamSession = database_1.StreamSession.create({
        stream_id: stream.id,
        user_id: this.user_id,
        session_id: this.session_id,
        token: (0, gateway_1.genVoiceToken)(),
    });
    await streamSession.save();
    // get the viewers: stream session tokens for this stream that have been used but not including stream owner
    const viewers = await database_1.StreamSession.find({
        where: {
            stream_id: stream.id,
            used: true,
            user_id: (0, typeorm_1.Not)(stream.owner_id),
        },
    });
    await (0, util_1.emitEvent)({
        event: "STREAM_CREATE",
        data: {
            stream_key: body.stream_key,
            rtc_server_id: stream.id, // for voice connections in guilds it is guild_id, for dm voice calls it seems to be DM channel id, for GoLive streams a generated number
            rtc_channel_id: (BigInt(stream.id) - 1n).toString(),
            viewer_ids: viewers.map((v) => v.user_id),
            region: guildRegion.name,
            paused: false,
        },
        channel_id: channelId,
        user_id: this.user_id,
    });
    await (0, util_1.emitEvent)({
        event: "STREAM_SERVER_UPDATE",
        data: {
            token: streamSession.token,
            stream_key: body.stream_key,
            guild_id: null, // not sure why its always null
            endpoint: stream.endpoint,
        },
        user_id: this.user_id,
    });
    console.log(`[Gateway/${this.user_id}] STREAM_WATCH for user ${this.user_id} in channel ${channelId} with stream key ${body.stream_key} in ${Date.now() - startTime}ms`);
}
//# sourceMappingURL=StreamWatch.js.map