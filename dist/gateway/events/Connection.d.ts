import WS from "ws";
import { WebSocket } from "@spacebar/gateway";
import { IncomingMessage } from "node:http";
export declare const openConnections: WebSocket[];
export declare function Connection(this: WS.Server, socket: WebSocket, request: IncomingMessage): Promise<void>;
//# sourceMappingURL=Connection.d.ts.map