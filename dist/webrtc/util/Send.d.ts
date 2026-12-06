import { VoiceOPCodes, VoicePayload } from "./Constants";
import { WebRtcWebSocket } from "./WebRtcWebSocket";
export declare const write: (socket: WebRtcWebSocket, buffer: Buffer | string) => Promise<unknown>;
export declare const currentSocket: (socket: WebRtcWebSocket) => WebRtcWebSocket;
export declare function Send(target: WebRtcWebSocket, data: VoicePayload): Promise<unknown> | undefined;
export declare function SendBinary(target: WebRtcWebSocket, op: VoiceOPCodes, payload: Buffer): Promise<unknown>;
//# sourceMappingURL=Send.d.ts.map