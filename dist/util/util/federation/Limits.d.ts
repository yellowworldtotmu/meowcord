export declare const RELAY_BODY_LIMIT: number;
export declare const FEDERATION_BODY_LIMIT: number;
export declare const UNVERIFIED_BODY_BUDGET: number;
export declare class ByteBudget {
    #private;
    private limit;
    constructor(limit: number);
    reserve(bytes: number): (() => void) | null;
    get used(): number;
}
export declare const federationBodyLimit: (path: string) => number;
export declare function precheckSignedRequest(headers: Record<string, string | string[] | undefined>, path: string, now?: number): {
    sender: string;
    limit: number;
    reserve: number;
};
//# sourceMappingURL=Limits.d.ts.map