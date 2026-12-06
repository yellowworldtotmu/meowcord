"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onSelectProtocol = onSelectProtocol;
const schemas_1 = require("@spacebar/schemas");
const webrtc_1 = require("@spacebar/webrtc");
const DaveSession_1 = require("../dave/DaveSession");
const DaveIdentity_1 = require("../util/DaveIdentity");
async function onSelectProtocol(payload) {
    if (!this.webRtcClient)
        return;
    const data = (0, schemas_1.validateSchema)("SelectProtocolSchema", payload.d);
    if (data.protocol !== "webrtc")
        return this.close(4000, "only webrtc protocol supported currently");
    const response = await webrtc_1.mediaServer.onOffer(this.webRtcClient, data.sdp ?? (typeof data.data === "string" ? data.data : ""), (data.codecs ?? []).filter((codec) => ["opus", "VP8", "VP9", "H264"].includes(codec.name)));
    this.daveVersion = Math.min(this.maxDaveVersion, DaveSession_1.DAVE_PROTOCOL_VERSION);
    await (0, webrtc_1.Send)(this, {
        op: webrtc_1.VoiceOPCodes.SESSION_DESCRIPTION,
        d: {
            video_codec: response.selectedVideoCodec,
            sdp: response.sdp,
            media_session_id: this.session_id,
            audio_codec: "opus",
            dave_protocol_version: this.daveVersion,
            ...(this.federation && this.channel_id && { meowcord_dave: { channel_id: this.channel_id, group: this.channel_id } }),
        },
    });
    const { voiceRoomId } = this.webRtcClient;
    const others = [...webrtc_1.mediaServer.getClientsForRtcServer(voiceRoomId)].filter((client) => client.user_id !== this.user_id);
    if (others.length)
        await (0, webrtc_1.Send)(this, {
            op: webrtc_1.VoiceOPCodes.CLIENTS_CONNECT,
            d: {
                user_ids: others.map((client) => client.user_id),
                ...(0, DaveIdentity_1.daveIds)(others.map((client) => client.websocket), this),
            },
        });
    await Promise.all(others.flatMap((client) => [
        (0, webrtc_1.Send)(client.websocket, {
            op: webrtc_1.VoiceOPCodes.CLIENTS_CONNECT,
            d: { user_ids: [this.user_id], ...(0, DaveIdentity_1.daveIds)([this], client.websocket) },
        }),
        (0, webrtc_1.Send)(client.websocket, {
            op: webrtc_1.VoiceOPCodes.CLIENT_FLAGS,
            d: { user_id: this.user_id, flags: 0 },
        }),
        (0, webrtc_1.Send)(client.websocket, {
            op: webrtc_1.VoiceOPCodes.CLIENT_PLATFORM,
            d: { user_id: this.user_id, platform: this.clientPlatform ?? 0 },
        }),
        (0, webrtc_1.Send)(this, { op: webrtc_1.VoiceOPCodes.CLIENT_FLAGS, d: { user_id: client.user_id, flags: 0 } }),
        (0, webrtc_1.Send)(this, {
            op: webrtc_1.VoiceOPCodes.CLIENT_PLATFORM,
            d: { user_id: client.user_id, platform: client.websocket.clientPlatform ?? 0 },
        }),
    ]));
    if (this.daveVersion > 0)
        await DaveSession_1.DaveSession.get(voiceRoomId, this.channel_id ?? voiceRoomId).join(this);
}
//# sourceMappingURL=SelectProtocol.js.map