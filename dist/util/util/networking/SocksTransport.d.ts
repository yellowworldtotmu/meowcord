import { Socket } from "node:net";
export type OutboundProxy = {
    host: string;
    port: number;
};
export type RawExchange = {
    status: number;
    headers: [string, string][];
    body: Buffer | null;
};
export declare const outboundProxy: () => OutboundProxy | "direct" | null;
export type OutboundProxyStatus = {
    mode: "proxy" | "direct" | "unset" | "invalid";
    proxy?: OutboundProxy;
    problem?: string;
};
export declare const outboundProxyStatus: () => OutboundProxyStatus;
export declare const socksTunnel: (proxy: OutboundProxy, target: URL, address: string, signal: AbortSignal) => Promise<Socket>;
export declare const socksExchange: (proxy: OutboundProxy, target: URL, address: string, method: string, headers: Record<string, string>, payload: Buffer | undefined, signal: AbortSignal, maxBytes: number, onHead?: () => void) => Promise<RawExchange>;
//# sourceMappingURL=SocksTransport.d.ts.map