"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onDaveReadyForTransition = onDaveReadyForTransition;
exports.onDaveInvalidCommitWelcome = onDaveInvalidCommitWelcome;
exports.onMlsKeyPackage = onMlsKeyPackage;
exports.onMlsCommitWelcome = onMlsCommitWelcome;
const DaveSession_1 = require("../dave/DaveSession");
const session = (socket) => (socket.daveVersion > 0 ? DaveSession_1.DaveSession.find(socket.webRtcClient?.voiceRoomId) : undefined);
async function onDaveReadyForTransition(data) {
    await session(this)?.onReadyForTransition(this.user_id, Number(data.d?.transition_id));
}
async function onDaveInvalidCommitWelcome(data) {
    await session(this)?.onInvalidCommitWelcome(this.user_id, Number(data.d?.transition_id));
}
async function onMlsKeyPackage(data) {
    if (!Buffer.isBuffer(data.d))
        return;
    await session(this)?.onKeyPackage(this, data.d);
}
async function onMlsCommitWelcome(data) {
    if (!Buffer.isBuffer(data.d))
        return;
    await session(this)?.onCommitWelcome(this, data.d);
}
//# sourceMappingURL=Dave.js.map