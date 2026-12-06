import http from "node:http";
import type { Duplex } from "node:stream";
import ws from "ws";
import type { FederatedVoiceSocket } from "./util/WebRtcWebSocket";
export declare class WebrtcServer {
    ws: ws.Server;
    port: number;
    server: http.Server;
    production: boolean;
    readonly noServer: boolean;
    constructor({ port, server, production, noServer, }: {
        port: number;
        server?: http.Server;
        production?: boolean;
        noServer?: boolean;
    });
    start(): Promise<void>;
    handleUpgrade(request: http.IncomingMessage, socket: Duplex, head: Buffer, federation?: FederatedVoiceSocket): void;
    stop(): Promise<void>;
}
//# sourceMappingURL=Server.d.ts.map