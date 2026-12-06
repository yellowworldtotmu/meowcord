import { Connection } from "@spacebar/util";
type ConnectionModule = {
    default: new () => Connection;
};
export declare function useBundledConnections(modules: ConnectionModule[]): void;
export declare class ConnectionLoader {
    static loadConnections(): Promise<void>;
    static getConnectionConfig<T>(id: string, defaults?: unknown): T;
    static setConnectionConfig(id: string, config: Partial<unknown>): Promise<void>;
}
export {};
//# sourceMappingURL=ConnectionLoader.d.ts.map