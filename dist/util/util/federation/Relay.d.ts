export declare const RELAY_METHODS: readonly ["GET", "POST", "PUT", "PATCH", "DELETE"];
export declare const RELAY_PATH_LIMIT = 2000;
export declare const segmentsOfRelayPath: (path: string) => string[];
export declare function relayPathProblem(path: unknown): string | null;
export declare function relayRouteAllowed(method: string, path: string): boolean;
export declare const relayLoopbackAllowed: (method: string, path: string) => boolean;
export declare const relayApiPath: (path: string) => string | null;
//# sourceMappingURL=Relay.d.ts.map