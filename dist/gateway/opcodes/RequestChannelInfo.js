"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onRequestChannelInfo = onRequestChannelInfo;
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const gateway_1 = require("@spacebar/gateway");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
async function onRequestChannelInfo({ d }) {
    // Schema validation can only accept either string or array, so transforming it here to support both
    if (!d.guild_id)
        throw new Error('"guild_id" is required');
    if (!d.fields)
        throw new Error('"fields" is required');
    if (typeof d.guild_id !== "string" || !(await database_1.Member.exists({ where: { id: this.user_id, guild_id: d.guild_id } })))
        return;
    if (util_1.Config.get().offload.gateway.channelInfoUrl !== null) {
        if (await (0, gateway_1.handleOffloadedGatewayRequest)(this, util_1.Config.get().offload.gateway.channelInfoUrl, d))
            return;
    }
    const occupied = (await database_1.Channel.find({
        where: {
            guild_id: d.guild_id,
            type: (0, typeorm_1.In)([schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_STAGE_VOICE]),
        },
        relations: {
            voice_states: true,
        },
    })).filter((c) => c.voice_states && c.voice_states.length > 0);
    const channels = [];
    for (const channel of occupied)
        if ((await (0, util_1.getPermission)(this.user_id, d.guild_id, channel.id).catch(() => null))?.has("VIEW_CHANNEL"))
            channels.push(channel);
    await (0, gateway_1.Send)(this, {
        op: gateway_1.OPCODES.Dispatch,
        t: "CHANNEL_INFO",
        d: {
            guild_id: d.guild_id,
            channels: await Promise.all(channels.map(async (c) => ({
                id: c.id,
                status: d.fields.includes("status") ? (c.status ?? null) : undefined,
                voice_start_time: d.fields.includes("voice_start_time") ? await database_1.VoiceChannels.startTime(c.id) : undefined,
            }))),
        },
    });
}
//# sourceMappingURL=RequestChannelInfo.js.map