"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onResume = onResume;
const tokenEquals_1 = require("@spacebar/api/util/utility/tokenEquals");
const VoiceSessions_1 = require("../util/VoiceSessions");
async function onResume(data) {
    if (this.user_id)
        return this.close(4005, "Already authenticated");
    const { server_id, session_id, token, seq_ack } = (data.d ?? {});
    const previous = VoiceSessions_1.VoiceSessions.find(server_id, session_id);
    if (!previous || !(0, tokenEquals_1.tokenEquals)(token, previous.token) || previous.sessionEnded || previous.resumedBy || !previous.webRtcClient)
        return this.close(4006, "Session no longer valid");
    if (previous.federation?.sender !== this.federation?.sender)
        return this.close(4006, "Session no longer valid");
    if (!(await VoiceSessions_1.VoiceSessions.isValid(previous))) {
        await VoiceSessions_1.VoiceSessions.end(previous);
        return this.close(4006, "Session no longer valid");
    }
    const replayed = await VoiceSessions_1.VoiceSessions.resume(this, previous, typeof seq_ack === "number" ? seq_ack : -1);
    if (replayed === null)
        return this.close(4006, "Session no longer valid");
    console.log(`[WebRTC] ${this.user_id} resumed voice session ${session_id} on ${server_id} after seq ${seq_ack ?? "none"}, replayed ${replayed} messages`);
}
//# sourceMappingURL=Resume.js.map