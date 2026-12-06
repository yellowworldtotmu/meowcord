import { Request } from "express";
import { FederationMove } from "@spacebar/database";
import { AuthorshipAliases, RegistryDocument, SignedEnvelope } from "@spacebar/util";
export interface MoveCounts {
    objects: number;
    users: number;
    guilds: number;
    channels: number;
    merged_users: number;
    merged_guilds: number;
    merged_channels: number;
    merged_other: number;
    blocks: number;
    verified_guilds: number;
    outbox: number;
    inbox_events: number;
    deliveries: number;
    former_recipients: number;
    e2ee_keys: number;
    peers: number;
    config_peers: number;
    retired: {
        winner: string;
        loser: string;
        kind: string;
    }[];
}
export declare const ownPreviousIds: () => string[];
export declare const instanceAliases: () => Map<string, string>;
export declare const resolveInstanceId: (id: string) => string;
export declare const isOwnInstanceId: (id: string | null | undefined) => boolean;
export declare const movedTo: (id: string) => string | null;
export declare const normalizeMoved: <T>(value: T) => T;
export declare const aliasCanonical: (canonical: string) => string;
export declare const authorshipAliases: () => AuthorshipAliases | undefined;
export declare function refreshAliases(): Promise<Map<string, string>>;
export declare function bridgeFor(id: string): Promise<{
    from: string;
    public_key: string;
} | null>;
export declare function rememberKeys(entries: {
    instance: string;
    public_key: string | null | undefined;
}[], source: string): Promise<void>;
export declare function knownKey(instance: string): Promise<string | null>;
export declare function prepareOwnMoves(): Promise<SignedEnvelope[]>;
export declare const ownMoveStatements: () => SignedEnvelope[];
export declare function runMove(move: FederationMove): Promise<FederationMove>;
export declare function learnRegistryMoves(document: RegistryDocument | null): Promise<number>;
export declare function resumeMoves(): Promise<number>;
export declare function receiveDirectMove(req: Request, sender: string, raw: Buffer): Promise<{
    status: string;
    detail: string;
} | {
    status: import("@spacebar/database").FederationMoveStatus;
    detail: string | null;
}>;
export declare function applyMoveManually(id: string): Promise<FederationMove | null>;
export declare function listMoves(limit?: number): Promise<{
    id: string;
    from: string;
    to: string;
    at: Date;
    source: string;
    status: import("@spacebar/database").FederationMoveStatus;
    detail: string | null;
    proof_kind: string | null;
    key_changed: boolean;
    counts: MoveCounts | null;
    created_at: Date;
    applied_at: Date | null;
}[]>;
export declare const ownMoveSummary: () => {
    previous_ids: string[];
    statements: {
        from: string;
        to: string | null;
        at: string | null;
        delivered: {
            at: string;
            status: string;
        } | null;
    }[];
};
export declare function announceOwnMoves(): Promise<number>;
//# sourceMappingURL=federationMoves.d.ts.map