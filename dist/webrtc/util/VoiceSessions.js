"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceSessions = void 0;
const database_1 = require("@spacebar/database");
const DaveSession_1 = require("../dave/DaveSession");
const Constants_1 = require("./Constants");
const MediaServer_1 = require("./MediaServer");
const Send_1 = require("./Send");
const RESUME_WINDOW = 30_000;
const FIRST_VALIDITY_CHECK = 300;
const VALIDITY_CHECK_INTERVAL = 1000;
const FINAL_CLOSE_CODES = new Set([1000, 4004, 4006, 4011, 4014, 4015]);
const sessions = new Map();
const sessionKey = (serverId, sessionId) => `${serverId}:${sessionId}`;
const SESSION_FIELDS = [
    "user_id",
    "session_id",
    "type",
    "server_id",
    "token",
    "channel_id",
    "webRtcClient",
    "voiceRoomId",
    "maxDaveVersion",
    "daveId",
    "daveVersion",
    "clientPlatform",
    "voiceSequence",
    "sentMessages",
    "sessionCleanups",
    "lastActivity",
    "speaking",
    "moderation",
];
exports.VoiceSessions = {
    find(serverId, sessionId) {
        return sessions.get(sessionKey(serverId, sessionId));
    },
    all() {
        return [...sessions.values()];
    },
    async register(socket) {
        const key = sessionKey(socket.server_id, socket.session_id);
        const previous = sessions.get(key);
        sessions.set(key, socket);
        if (previous && previous !== socket) {
            await exports.VoiceSessions.end(previous, previous.channel_id !== socket.channel_id);
            if (previous.readyState === 1)
                previous.close(4006, "Session replaced");
        }
    },
    async isValid(socket) {
        if (socket.type === "stream")
            return database_1.StreamSession.exists({
                where: {
                    stream_id: socket.server_id,
                    user_id: socket.user_id,
                    token: socket.token,
                    session_id: socket.session_id,
                },
            });
        return database_1.VoiceState.exists({
            where: {
                user_id: socket.user_id,
                session_id: socket.session_id,
                token: socket.token,
                channel_id: socket.channel_id,
            },
        });
    },
    async end(socket, notify = true) {
        if (socket.sessionEnded || socket.resumedBy)
            return;
        socket.sessionEnded = true;
        clearTimeout(socket.resumeTimer);
        const key = sessionKey(socket.server_id, socket.session_id);
        if (sessions.get(key) === socket)
            sessions.delete(key);
        const client = socket.webRtcClient;
        if (!socket.user_id || !client)
            return;
        MediaServer_1.mediaServer.onClientClose(client);
        await DaveSession_1.DaveSession.find(client.voiceRoomId)?.leave(socket.user_id, socket);
        if (notify)
            await Promise.all([...MediaServer_1.mediaServer.getClientsForRtcServer(client.voiceRoomId)]
                .filter((other) => other.user_id !== socket.user_id)
                .map((other) => (0, Send_1.Send)(other.websocket, { op: Constants_1.VoiceOPCodes.CLIENT_DISCONNECT, d: { user_id: socket.user_id } })));
        for (const cleanup of socket.sessionCleanups ?? [])
            await cleanup().catch((error) => console.error("[WebRTC] session cleanup failed", error));
    },
    async onSocketClosed(socket, code) {
        if (socket.resumedBy || socket.sessionEnded)
            return;
        if (!socket.user_id || !socket.webRtcClient || FINAL_CLOSE_CODES.has(code))
            return exports.VoiceSessions.end(socket);
        const deadline = Date.now() + RESUME_WINDOW;
        const check = async () => {
            if (socket.resumedBy || socket.sessionEnded)
                return;
            if (Date.now() > deadline || !(await exports.VoiceSessions.isValid(socket)))
                return exports.VoiceSessions.end(socket);
            socket.resumeTimer = setTimeout(check, VALIDITY_CHECK_INTERVAL);
        };
        socket.resumeTimer = setTimeout(check, FIRST_VALIDITY_CHECK);
    },
    async resume(socket, previous, seqAck) {
        if (previous.sessionEnded || previous.resumedBy)
            return null;
        clearTimeout(previous.resumeTimer);
        for (const field of SESSION_FIELDS)
            socket[field] = previous[field];
        previous.resumedBy = socket;
        sessions.set(sessionKey(socket.server_id, socket.session_id), socket);
        if (socket.webRtcClient) {
            socket.webRtcClient.websocket = socket;
            DaveSession_1.DaveSession.find(socket.webRtcClient.voiceRoomId)?.rebind(socket.user_id, previous, socket);
        }
        if (previous.readyState === 1)
            previous.close(4000, "Session resumed elsewhere");
        await (0, Send_1.Send)(socket, { op: Constants_1.VoiceOPCodes.RESUMED, d: null });
        if (socket.version < 8)
            return 0;
        const missed = (socket.sentMessages ?? []).filter((message) => {
            const ahead = (message.seq - seqAck) & 0xffff;
            return seqAck < 0 || (ahead > 0 && ahead < 0x8000);
        });
        for (const message of missed)
            await (0, Send_1.write)(socket, message.data);
        return missed.length;
    },
};
//# sourceMappingURL=VoiceSessions.js.map