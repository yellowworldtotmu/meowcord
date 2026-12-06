"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onStreamSetPaused = onStreamSetPaused;
const database_1 = require("@spacebar/database");
const gateway_1 = require("@spacebar/gateway");
const util_1 = require("@spacebar/util");
async function onStreamSetPaused({ d }) {
    if (typeof d?.stream_key !== "string")
        return;
    if (await util_1.FederatedVoice.relayStream(this.user_id, this.session_id, "paused", { stream_key: d.stream_key, paused: !!d.paused }))
        return;
    const { channelId, userId } = (0, gateway_1.parseStreamKey)(d.stream_key);
    if (userId !== this.user_id)
        return;
    const stream = await database_1.Stream.findOne({ where: { channel_id: channelId, owner_id: userId } });
    if (stream)
        await database_1.GoLiveStreams.publishUpdate(stream.id, !!d.paused);
}
//# sourceMappingURL=StreamSetPaused.js.map