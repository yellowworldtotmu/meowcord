"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentSocket = exports.write = void 0;
exports.Send = Send;
exports.SendBinary = SendBinary;
const util_1 = require("@spacebar/util");
const Constants_1 = require("./Constants");
const unsequenced = new Set([Constants_1.VoiceOPCodes.HELLO, Constants_1.VoiceOPCodes.HEARTBEAT_ACK, Constants_1.VoiceOPCodes.RESUMED]);
const REPLAY_BUFFER_SIZE = 256;
const write = (socket, buffer) => new Promise((res) => {
    if (socket.readyState === 1)
        socket.send(buffer, () => res(null));
    else
        res(null);
});
exports.write = write;
const currentSocket = (socket) => {
    while (socket.resumedBy)
        socket = socket.resumedBy;
    return socket;
};
exports.currentSocket = currentSocket;
const nextSequence = (socket) => {
    socket.voiceSequence = ((socket.voiceSequence ?? 0) + 1) & 0xffff;
    return socket.voiceSequence;
};
const remember = (socket, seq, data) => {
    socket.sentMessages ??= [];
    socket.sentMessages.push({ seq, data });
    if (socket.sentMessages.length > REPLAY_BUFFER_SIZE)
        socket.sentMessages.shift();
};
const inOrder = (socket, send) => {
    const next = (socket.federationOutbox ?? Promise.resolve()).then(send).catch((error) => console.error("[WebRTC] could not send to a federated voice socket", error));
    socket.federationOutbox = next;
    return next;
};
function Send(target, data) {
    const socket = (0, exports.currentSocket)(target);
    if (process.env.WRTC_WS_VERBOSE)
        console.log(`[WebRTC] Outgoing message: ${JSON.stringify(data)}`);
    if (socket.encoding !== "json")
        return;
    const { federation } = socket;
    if (federation)
        return inOrder(socket, async () => sendJson(socket, { ...data, d: await federation.outgoing(data.d) }));
    return sendJson(socket, data);
}
function sendJson(socket, data) {
    if (socket.version < 8 || unsequenced.has(data.op))
        return (0, exports.write)(socket, JSON.stringify(data, util_1.JSONReplacer));
    const seq = nextSequence(socket);
    const message = JSON.stringify({ ...data, seq }, util_1.JSONReplacer);
    remember(socket, seq, message);
    return (0, exports.write)(socket, message);
}
function SendBinary(target, op, payload) {
    const socket = (0, exports.currentSocket)(target);
    if (process.env.WRTC_WS_VERBOSE)
        console.log(`[WebRTC] Outgoing binary op ${op} (${payload.length} bytes)`);
    if (socket.federation)
        return inOrder(socket, () => sendBinary(socket, op, payload));
    return sendBinary(socket, op, payload);
}
function sendBinary(socket, op, payload) {
    if (socket.version < 8)
        return (0, exports.write)(socket, Buffer.concat([Buffer.from([op]), payload]));
    const seq = nextSequence(socket);
    const header = Buffer.alloc(3);
    header.writeUInt16BE(seq, 0);
    header.writeUInt8(op, 2);
    const message = Buffer.concat([header, payload]);
    remember(socket, seq, message);
    return (0, exports.write)(socket, message);
}
//# sourceMappingURL=Send.js.map