export declare const FEDERATION_MEDIA_PREFIX = "/federation-media";
export declare const FEDERATION_UPLOAD_PREFIX = "/federation-upload";
export declare const COLLECTIBLE_ART_SLOTS: readonly ["animated", "static", "video", "effect", "thumbnail", "reduced"];
export type FederatedMediaKind = "attachment" | "image" | "sticker" | "external" | "collectible";
export declare const federatedMediaKind: (pathname: string) => FederatedMediaKind | null;
export declare const federatedMediaMaxBytes: (pathname: string, limit: number) => number;
export declare const isFederatedUploadPath: (pathname: string) => boolean;
export declare const filterMediaQuery: (search: string | URLSearchParams) => string;
export declare const federatedMediaType: (kind: FederatedMediaKind, type: string | null | undefined) => string | null;
export declare const federationMediaUrl: (cdnBase: string, instance: string, pathname: string, search?: string) => string;
export declare const rewriteMediaUrl: (value: string, origins: ReadonlyMap<string, string>, cdnBase: string) => string;
export declare const rewriteMediaUrls: <T>(value: T, origins: ReadonlyMap<string, string>, cdnBase: string, depth?: number) => T;
export declare const parseFederationMediaPath: (rest: string) => {
    instance: string;
    pathname: string;
    kind: FederatedMediaKind;
} | null;
export declare const parseByteRange: (header: string | undefined, size: number) => "invalid" | {
    start: number;
    end: number;
} | null;
export declare class ByteLru<V extends {
    size: number;
}> {
    private maxBytes;
    private entries;
    private bytes;
    constructor(maxBytes: () => number);
    get(key: string, now?: number): V | undefined;
    set(key: string, value: V, ttlMs: number, now?: number): boolean;
    delete(key: string): void;
    trim(limit?: number): void;
    get size(): number;
    get count(): number;
}
export declare class WindowLimiter {
    private limit;
    private windowMs;
    private windows;
    constructor(limit: () => number, windowMs?: number);
    take(key: string, now?: number): boolean;
    retryAfter(key: string, now?: number): number;
}
//# sourceMappingURL=Media.d.ts.map