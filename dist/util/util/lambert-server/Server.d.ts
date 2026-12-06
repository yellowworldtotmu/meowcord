import { Application, Router } from "express";
import http, { Server as HTTPServer } from "node:http";
export type ServerOptions = {
    port: number;
    host: string;
    production: boolean;
    serverInitLogging: boolean;
    server: http.Server;
    app: Application;
};
export declare class Server {
    app: Application;
    http: HTTPServer;
    options: ServerOptions;
    routes: Router[];
    constructor(opts?: Partial<ServerOptions>);
    start(): Promise<void>;
    registerRoute(root: string, file: string, destRouter?: Router | undefined, loaded?: unknown): Router | undefined;
    stop(): Promise<void>;
}
//# sourceMappingURL=Server.d.ts.map