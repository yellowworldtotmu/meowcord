import { Server, ServerOptions } from "lambert-server/Server";
export type SpacebarServerOptions = ServerOptions;
declare global {
    namespace Express {
        interface Request {
            server: SpacebarServer;
        }
    }
}
export declare class SpacebarServer extends Server {
    options: SpacebarServerOptions;
    constructor(opts?: Partial<SpacebarServerOptions>);
    mount(): Promise<void>;
    start(): Promise<void>;
}
//# sourceMappingURL=Server.d.ts.map