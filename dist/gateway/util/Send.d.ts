import { Payload, WebSocket } from "@spacebar/gateway";
export declare function serializePayload(data: Payload): string;
export declare function Send(target: WebSocket, data: Payload, guildId?: string): Promise<unknown>;
//# sourceMappingURL=Send.d.ts.map