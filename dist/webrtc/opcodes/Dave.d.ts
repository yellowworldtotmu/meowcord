import { VoicePayload, WebRtcWebSocket } from "../util";
export declare function onDaveReadyForTransition(this: WebRtcWebSocket, data: VoicePayload): Promise<void>;
export declare function onDaveInvalidCommitWelcome(this: WebRtcWebSocket, data: VoicePayload): Promise<void>;
export declare function onMlsKeyPackage(this: WebRtcWebSocket, data: VoicePayload): Promise<void>;
export declare function onMlsCommitWelcome(this: WebRtcWebSocket, data: VoicePayload): Promise<void>;
//# sourceMappingURL=Dave.d.ts.map