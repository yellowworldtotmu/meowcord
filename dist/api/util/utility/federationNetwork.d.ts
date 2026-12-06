import type { IncomingMessage } from "node:http";
import { Request } from "express";
import { FederationRequestError } from "@spacebar/util";
export declare const MAX_FEDERATION_BODY: number;
export declare const MOVE_PATH = "/move";
type Trust = {
    public_key: string;
    source: "registry" | "peer";
};
type Decision = {
    trust: Trust;
    reason: null;
    detail: null;
} | {
    trust: null;
    reason: string;
    detail: string;
};
export declare const ownInstance: () => string;
export declare const instanceBaseUrl: (id: string) => string;
export declare const invalidateTrust: (id?: string) => void;
export declare const trustDecision: (id: string) => Promise<Decision>;
export declare const trustFor: (id: string) => Promise<Trust | null>;
export declare function trustedSender(sender: string): Promise<Trust>;
export interface SignedResponse<T = unknown> {
    status: number;
    body: T;
}
export declare function signedFetch<T = unknown>(instance: string, method: string, path: string, body?: unknown, timeoutMs?: number): Promise<SignedResponse<T>>;
export declare const takeInbound: (sender: string) => boolean;
export declare function verifySignedWith(req: Request, body: Buffer, publicKey: string): {
    sender: string;
    timestamp: number;
    nonce: string;
};
export declare function verifyInbound(req: Request): Promise<{
    sender: string;
    own: string;
    body: Buffer<ArrayBufferLike>;
}>;
export declare function verifyUpgrade(req: IncomingMessage): Promise<string>;
export declare function signedUpgradeHeaders(instance: string, path: string): {
    "meowcord-instance": string;
    "meowcord-timestamp": string;
    "meowcord-nonce": string;
    "meowcord-signature": string;
};
export declare const inboundJson: (body: Buffer) => Record<string, unknown>;
export declare function federationGate(req: Request, res: import("express").Response, next: import("express").NextFunction): Promise<void>;
export declare const federationHandler: (handler: (req: Request, sender: string, body: Record<string, unknown>) => Promise<{
    status?: number;
    body: unknown;
}>) => (req: Request, res: import("express").Response) => Promise<void>;
export declare const federationError: (error: unknown) => {
    status: number;
    body: {
        code: string;
        error: string;
    };
};
export declare const hostTransportError: (instance: string, error: unknown) => FederationRequestError;
export declare const hostAnswerError: (instance: string, status: number, body: unknown) => import("@spacebar/util").ApiError | FederationRequestError;
export {};
//# sourceMappingURL=federationNetwork.d.ts.map