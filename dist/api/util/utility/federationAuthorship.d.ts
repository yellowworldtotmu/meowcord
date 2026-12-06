import { Request } from "express";
import { FederationRequestError } from "@spacebar/util";
export declare const authorshipCutoff: () => Promise<number>;
export declare function guardIncoming(value: unknown, host: string): Promise<{
    top: import("@spacebar/util").AuthorshipState | null;
    refused: number;
}>;
export declare function attachStoredAuthorship<T>(wire: T): Promise<T>;
export interface AuthoredRelay {
    kind: "create" | "edit" | "thread";
    channel: string;
    message: string | null;
}
export declare const authoredRelay: (method: string, path: string) => AuthoredRelay | null;
export declare function acceptRelayAuthorship(sender: string, actor: string, method: string, path: string, token: unknown): Promise<string | null>;
export declare function reportAuthorshipMismatch(sender: string, token: string, answer: unknown): Promise<void>;
export declare const relayedAuthorship: (req: Request) => string | undefined;
export interface RelayedFile {
    field: string;
    filename: string;
    data: string;
}
export declare class UnverifiedEditError extends FederationRequestError {
    constructor(host: string);
}
export declare function homeAuthorship(options: {
    method: string;
    path: string;
    user_id: string;
    host: string;
    body: unknown;
    files: RelayedFile[];
    current: () => Promise<unknown>;
}): Promise<string | null>;
//# sourceMappingURL=federationAuthorship.d.ts.map