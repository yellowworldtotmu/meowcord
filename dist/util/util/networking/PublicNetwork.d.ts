import type { Socket } from "node:net";
export * from "./PublicFetchError";
export declare function isPrivateAddress(address: string): boolean;
export declare function isPublicUrl(url: string | URL, opts?: {
    httpsOnly?: boolean;
}): Promise<boolean>;
export interface PublicFetchLimits {
    maxBytes?: number;
    timeoutMs?: number;
    firstByteMs?: number;
    trustedCdnOrigin?: string;
    allowExternal?: boolean;
}
export declare function isTrustedCdnAsset(url: URL, origin?: string): boolean;
export declare const orderAddresses: <T extends {
    family: number;
}>(hostname: string, addresses: T[], now?: number) => T[];
export declare const rememberFamily: (hostname: string, family: number, now?: number) => void;
export declare function publicTunnel(url: URL, signal: AbortSignal): Promise<Socket | null>;
type PublicFetch = (url: string, init: RequestInit, redirects: number, limits: PublicFetchLimits) => Promise<Response>;
export declare function usePublicFetch(next: PublicFetch): void;
export declare const hasPublicFetchOverride: () => boolean;
export declare function fetchPublicUrl(url: string, init?: RequestInit, redirects?: number, limits?: PublicFetchLimits): Promise<Response>;
//# sourceMappingURL=PublicNetwork.d.ts.map