import { VoicePayload, WebRtcWebSocket } from "../util";
export type OPCodeHandler = (this: WebRtcWebSocket, data: VoicePayload) => Promise<void>;
declare const _default: {
    [key: number]: OPCodeHandler;
};
export default _default;
//# sourceMappingURL=index.d.ts.map