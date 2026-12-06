import type { IncomingMessage } from "node:http";
export declare const isTrustedProxy: (address: string | undefined | null, trustedProxies?: string | boolean | null) => boolean;
export declare const clientAddress: (request: IncomingMessage, forwardedFor: string | null, trustedProxies?: string | boolean | null) => string | undefined;
//# sourceMappingURL=ClientAddress.d.ts.map