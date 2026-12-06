import http from "node:http";
import type { Duplex } from "node:stream";
import ws from "ws";
import { Server, ServerOptions } from "lambert-server";
export declare class GatewayServer extends Server {
    ws: ws.Server;
    remoteAuth: ws.Server;
    upgradeRoutes: Map<string, (request: http.IncomingMessage, socket: Duplex, head: Buffer) => void>;
    constructor(options?: Partial<ServerOptions>);
    start(): Promise<void>;
    stop(): Promise<void>;
}
//# sourceMappingURL=Server.d.ts.map