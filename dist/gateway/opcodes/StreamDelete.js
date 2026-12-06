"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onStreamDelete = onStreamDelete;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
const instanceOf_1 = require("./instanceOf");
const schemas_1 = require("@spacebar/schemas");
async function onStreamDelete(data) {
    const startTime = Date.now();
    instanceOf_1.check.call(this, schemas_1.StreamDeleteSchema, data.d);
    const body = data.d;
    if (await util_1.FederatedVoice.relayStream(this.user_id, this.session_id, "delete", { ...body }))
        return;
    let parsedKey;
    try {
        parsedKey = (0, gateway_1.parseStreamKey)(body.stream_key);
    }
    catch (e) {
        return;
    }
    // noinspection JSUnusedLocalSymbols - TODO: what is type here?
    const { userId, channelId, guildId, type } = parsedKey;
    // when a user selects to stop watching another user stream, this event gets triggered
    // just disconnect user without actually deleting stream
    if (this.user_id !== userId) {
        await (0, util_1.emitEvent)({
            event: "STREAM_DELETE",
            data: {
                stream_key: body.stream_key,
            },
            user_id: this.user_id,
        });
        return;
    }
    const stream = await database_1.Stream.findOne({
        where: { channel_id: channelId, owner_id: userId },
        relations: { channel: true },
    });
    if (!stream || (stream.channel.guild_id ?? null) !== (guildId ?? null))
        return;
    await stream.remove();
    const voiceState = await database_1.VoiceState.findOne({
        where: { user_id: this.user_id },
        // relations: { member: true }, // TODO: actually add the relation
    });
    if (voiceState) {
        voiceState.self_stream = false;
        await voiceState.save();
        const member = voiceState.guild_id
            ? await database_1.Member.findOne({
                where: { id: voiceState.user_id, guild_id: voiceState.guild_id },
                relations: { user: true, roles: true },
            })
            : null;
        await (0, util_1.emitEvent)({
            event: "VOICE_STATE_UPDATE",
            data: {
                ...voiceState.toPublicVoiceState(),
                member: member?.toPublicMember(),
            },
            guild_id: guildId,
            channel_id: channelId,
        });
    }
    await (0, util_1.emitEvent)({
        event: "STREAM_DELETE",
        data: {
            stream_key: body.stream_key,
        },
        guild_id: guildId,
        channel_id: channelId,
    });
    console.log(`[Gateway/${this.user_id}] STREAM_DELETE for user ${this.user_id} in channel ${channelId} with stream key ${body.stream_key} in ${Date.now() - startTime}ms`);
}
//# sourceMappingURL=StreamDelete.js.map