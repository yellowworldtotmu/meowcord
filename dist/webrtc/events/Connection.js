"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Connection = Connection;
const gateway_1 = require("@spacebar/gateway");
const node_url_1 = require("node:url");
const util_1 = require("../util");
const Close_1 = require("./Close");
const Message_1 = require("./Message");
const MAX_QUEUED_MESSAGES = 32;
async function Connection(socket, request) {
    try {
        socket.remoteAddress = request.socket.remoteAddress;
        socket.on("error", (error) => console.error("[WebRTC]", error));
        socket.on("close", Close_1.onClose.bind(socket));
        socket.on("message", (buffer, isBinary) => {
            if ((socket.queuedMessages ?? 0) >= MAX_QUEUED_MESSAGES)
                return socket.close(4008, "Too many pending commands");
            socket.queuedMessages = (socket.queuedMessages ?? 0) + 1;
            socket.inbox = (socket.inbox ?? Promise.resolve())
                .then(() => Message_1.onMessage.call(socket, buffer, isBinary))
                .finally(() => {
                socket.queuedMessages = (socket.queuedMessages ?? 1) - 1;
            });
        });
        console.log("[WebRTC] new connection", request.url);
        if (process.env.WS_LOGEVENTS) {
            [
                "close",
                "error",
                "upgrade",
                //"message",
                "open",
                "ping",
                "pong",
                "unexpected-response",
            ].forEach((x) => {
                socket.on(x, (y) => console.log("[WebRTC]", x, y));
            });
        }
        const { searchParams } = new node_url_1.URL(`http://localhost${request.url}`);
        socket.encoding = "json";
        socket.version = Math.min(Number(searchParams.get("v")) || 3, 9);
        socket.voiceSequence = 0;
        socket.maxDaveVersion = 0;
        socket.daveVersion = 0;
        if (socket.version < 3)
            return socket.close(gateway_1.CLOSECODES.Unknown_error, "invalid version");
        (0, gateway_1.setHeartbeat)(socket);
        socket.authenticationTimeout = setTimeout(() => socket.terminate(), 1000 * 30);
        await (0, util_1.Send)(socket, {
            op: util_1.VoiceOPCodes.HELLO,
            d: {
                v: socket.version,
                heartbeat_interval: 13750,
            },
        });
    }
    catch (error) {
        console.error("[WebRTC]", error);
        return socket.close(gateway_1.CLOSECODES.Unknown_error);
    }
}
//# sourceMappingURL=Connection.js.map