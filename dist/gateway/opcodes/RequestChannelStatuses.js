"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onRequestChannelStatuses = onRequestChannelStatuses;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
async function onRequestChannelStatuses({ d }) {
    // Schema validation can only accept either string or array, so transforming it here to support both
    if (!d.guild_id)
        throw new Error('"guild_id" is required');
    if (typeof d.guild_id !== "string" || !(await database_1.Member.exists({ where: { id: this.user_id, guild_id: d.guild_id } })))
        return;
    if (util_1.Config.get().offload.gateway.channelStatusesUrl !== null) {
        if (await (0, gateway_1.handleOffloadedGatewayRequest)(this, util_1.Config.get().offload.gateway.channelStatusesUrl, d))
            return;
    }
    const channels = [];
    for (const channel of await database_1.Channel.find({
        where: { guild_id: d.guild_id, status: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
        select: { id: true, status: true },
    }))
        if ((await (0, util_1.getPermission)(this.user_id, d.guild_id, channel.id).catch(() => null))?.has("VIEW_CHANNEL"))
            channels.push(channel);
    await (0, gateway_1.Send)(this, {
        op: gateway_1.OPCODES.Dispatch,
        t: "CHANNEL_STATUSES",
        d: {
            guild_id: d.guild_id,
            channels: channels.map((channel) => ({ id: channel.id, status: channel.status })),
        },
    });
}
//# sourceMappingURL=RequestChannelStatuses.js.map