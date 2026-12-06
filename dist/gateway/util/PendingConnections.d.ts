import { WebSocket } from "./WebSocket";
export declare const pendingConnections: (address: string) => number;
export declare function admitPendingConnection(socket: WebSocket, address: string | undefined, limit: number): boolean;
export declare function settlePendingConnection(socket: WebSocket): void;
//# sourceMappingURL=PendingConnections.d.ts.map