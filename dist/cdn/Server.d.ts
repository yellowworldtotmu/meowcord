import { Server, ServerOptions } from "lambert-server/Server";
export type CDNServerOptions = ServerOptions;
export declare class CDNServer extends Server {
    options: CDNServerOptions;
    constructor(options?: Partial<CDNServerOptions>);
    start(): Promise<void>;
    migrateAttachments(): Promise<void>;
    stop(): Promise<void>;
}
//# sourceMappingURL=Server.d.ts.map