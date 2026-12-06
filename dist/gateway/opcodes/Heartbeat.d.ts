import { Payload, WebSocket } from "@spacebar/gateway";
export interface QoSPayload {
    ver: number;
    active: boolean;
    reasons: string[];
}
export declare function onHeartbeat(this: WebSocket, data: Payload): Promise<void>;
//# sourceMappingURL=Heartbeat.d.ts.map