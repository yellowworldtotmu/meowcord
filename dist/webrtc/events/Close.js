"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onClose = onClose;
const VoiceSessions_1 = require("../util/VoiceSessions");
async function onClose(code, reason) {
    console.log("[WebRTC] closed", code, reason.toString());
    clearTimeout(this.heartbeatTimeout);
    clearTimeout(this.readyTimeout);
    clearTimeout(this.authenticationTimeout);
    this.removeAllListeners();
    await VoiceSessions_1.VoiceSessions.onSocketClosed(this, code);
}
//# sourceMappingURL=Close.js.map