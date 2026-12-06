import { WebSocket, Payload } from "@spacebar/gateway";
export declare function cancelPendingPresence(socket: WebSocket): void;
export declare function onPresenceUpdate(this: WebSocket, { d }: Payload): Promise<void>;
//# sourceMappingURL=PresenceUpdate.d.ts.map