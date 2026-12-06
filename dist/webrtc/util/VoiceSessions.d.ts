import { WebRtcWebSocket } from "./WebRtcWebSocket";
export declare const VoiceSessions: {
    find(serverId?: string, sessionId?: string): WebRtcWebSocket | undefined;
    all(): WebRtcWebSocket[];
    register(socket: WebRtcWebSocket): Promise<void>;
    isValid(socket: WebRtcWebSocket): Promise<boolean>;
    end(socket: WebRtcWebSocket, notify?: boolean): Promise<void>;
    onSocketClosed(socket: WebRtcWebSocket, code: number): Promise<void>;
    resume(socket: WebRtcWebSocket, previous: WebRtcWebSocket, seqAck: number): Promise<number | null>;
};
//# sourceMappingURL=VoiceSessions.d.ts.map