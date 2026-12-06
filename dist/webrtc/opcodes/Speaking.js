"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.relaySpeaking = relaySpeaking;
exports.onSpeaking = onSpeaking;
const util_1 = require("../util");
// {"speaking":1,"delay":5,"ssrc":2805246727}
async function relaySpeaking(socket, speaking) {
    if (!socket.webRtcClient)
        return;
    await Promise.all(Array.from(util_1.mediaServer.getClientsForRtcServer(socket.webRtcClient.voiceRoomId)).map((client) => {
        if (client.user_id === socket.user_id)
            return Promise.resolve();
        const ssrc = client.getOutgoingStreamSSRCsForUser(socket.user_id).audio_ssrc;
        if (!ssrc)
            return Promise.resolve();
        return (0, util_1.Send)(client.websocket, {
            op: util_1.VoiceOPCodes.SPEAKING,
            d: {
                user_id: socket.user_id,
                speaking,
                ssrc,
            },
        });
    }));
}
async function onSpeaking(data) {
    if (!this.webRtcClient)
        return;
    this.speaking = Number(data.d?.speaking) || 0;
    this.lastActivity = Date.now();
    await relaySpeaking(this, this.moderation?.mute ? 0 : data.d.speaking);
}
//# sourceMappingURL=Speaking.js.map