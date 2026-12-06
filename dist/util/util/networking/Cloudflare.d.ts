export declare const DEFAULT_TRUSTED_PROXIES = "loopback, linklocal, uniquelocal";
export declare function isCloudflareAddress(address: string | undefined | null): boolean;
export declare function behindCloudflare<T extends string | undefined | null>(address: T, connectingIp: string | string[] | undefined): T | string;
type ClientRequest = {
    ip?: string;
    headers: Record<string, string | string[] | undefined>;
    socket: {
        remoteAddress?: string;
    };
    app: {
        get(name: string): unknown;
    };
};
export declare function headerAddress(value: string | string[] | undefined): string | undefined;
export declare function resolveClientAddress(req: ClientRequest, forwardedFor: string | null | undefined): string | undefined;
export declare function useClientAddress(app: {
    set(name: string, value: unknown): unknown;
    use(handler: (req: never, res: never, next: () => void) => void): unknown;
}, security: () => {
    trustedProxies: string | boolean | null;
    forwardedFor: string | null;
}): void;
export {};
//# sourceMappingURL=Cloudflare.d.ts.map