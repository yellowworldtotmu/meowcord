import { VoicePayload, WebRtcWebSocket } from "../util";
export declare function relaySpeaking(socket: WebRtcWebSocket, speaking: number): Promise<void>;
export declare function onSpeaking(this: WebRtcWebSocket, data: VoicePayload): Promise<void>;
//# sourceMappingURL=Speaking.d.ts.map