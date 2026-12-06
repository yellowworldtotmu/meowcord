import { KeyObject } from "node:crypto";
import { SignedEnvelope } from "./Protocol";
export declare const MOVE_STATEMENT_TYPE = "instance_move";
export declare const MOVE_STATEMENT_VERSION = 1;
export declare const MAX_MOVE_HOPS = 8;
export declare const MAX_PREVIOUS_IDS = 10;
export declare const MOVE_CLOCK_SKEW: number;
export type MoveProofKind = "statement" | "announce";
export interface MoveStatement {
    type: typeof MOVE_STATEMENT_TYPE;
    v: number;
    from: string;
    to: string;
    at: string;
    public_key: string;
}
export interface RegistryMove {
    from: string;
    to: string;
    at: string;
    public_key: string | null;
    proof: SignedEnvelope | null;
    review: "proof" | "admin";
}
export type MoveProofResult = {
    ok: true;
    kind: MoveProofKind;
    newKey: string;
    at: string | null;
} | {
    ok: false;
    reason: string;
};
export declare const isEnvelope: (value: unknown) => value is SignedEnvelope;
export declare const signMoveStatement: (options: {
    from: string;
    to: string;
    at: Date;
    publicKey: string;
    privateKey: KeyObject;
}) => SignedEnvelope;
export declare const readMoveStatement: (envelope: unknown) => MoveStatement | null;
export declare function verifyMoveProof(options: {
    from: string;
    to: string;
    proof: unknown;
    knownKey: string | null | undefined;
    now?: number;
}): MoveProofResult;
export declare const cleanRegistryMoves: (value: unknown) => RegistryMove[];
export declare function moveAliases(moves: {
    from: string;
    to: string;
    at: Date | string;
}[]): Map<string, string>;
export declare function resolveInstance(id: string, aliases: Map<string, string>): string;
export declare const renamedHandle: (username: string, from: string, to: string) => string;
export declare const renameCanonical: (value: string, from: string, to: string) => string;
export declare function mapCanonicals<T>(value: T, map: (instance: string) => string | null, depth?: number): T;
export declare const cleanPreviousIds: (value: unknown, ownId: string | null) => string[];
export type MoveRefusal = "same" | "own_target" | "own_source" | "still_listed" | "taken" | "blocked_target";
export declare function moveRefusal(move: {
    from: string;
    to: string;
}, context: {
    ownId: string | null;
    previousIds: string[];
    listedFrom: boolean;
    targetKey: string | null;
    newKey: string | null;
}): {
    code: MoveRefusal;
    detail: string;
} | null;
//# sourceMappingURL=Moves.d.ts.map