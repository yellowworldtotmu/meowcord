export type PublicFetchFailure = "timeout" | "unreachable" | "dns" | "tls" | "proxy" | "other";
export declare class PublicFetchError extends Error {
    kind: PublicFetchFailure;
    cause?: unknown;
    constructor(kind: PublicFetchFailure, message: string, cause?: unknown);
}
export declare const publicFetchFailure: (error: unknown) => PublicFetchFailure;
//# sourceMappingURL=PublicFetchError.d.ts.map