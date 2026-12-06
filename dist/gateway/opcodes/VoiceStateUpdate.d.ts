import { Payload, WebSocket } from "@spacebar/gateway";
import { VoiceStateRequest } from "@spacebar/util";
export declare function onVoiceStateUpdate(this: WebSocket, data: Payload): Promise<void>;
export declare function applyVoiceStateUpdate(user_id: string, session_id: string, body: VoiceStateRequest): Promise<Record<string, unknown> | null>;
//# sourceMappingURL=VoiceStateUpdate.d.ts.map