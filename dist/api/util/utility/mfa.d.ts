import { Request, Response } from "express";
import { BackupCode, SecurityKey, User } from "@spacebar/database";
export declare class ResponseError extends Error {
    status: number;
    body: Record<string, unknown>;
    constructor(status: number, body: Record<string, unknown>);
}
export declare const MfaInvalidCode: () => ResponseError;
export declare const MfaInvalidTicket: () => ResponseError;
type Ticket = {
    typ: string;
    uid?: string;
    ch?: string;
    origin?: string;
    [key: string]: unknown;
};
export declare const signTicket: (payload: Ticket, expiresIn?: number) => string;
export declare function readTicket<T extends Ticket = Ticket>(token: unknown, typ: string): T | null;
export declare const b64url: (buf: Buffer | Uint8Array) => string;
export declare function requestOrigin(req: Request): string;
export declare function guardedMfaAttempt(ticket: string, verify: () => Promise<boolean>): Promise<boolean>;
export declare const DIRECT_CODE_ATTEMPTS = 10;
export declare const DIRECT_CODE_WINDOW_SECONDS: number;
export declare function throttledCodeAttempt(user_id: string, verify: () => boolean | Promise<boolean>): Promise<boolean>;
export declare function verifyTotp(secret: string | undefined, code: unknown): boolean;
export declare function consumeBackupCode(user_id: string, code: unknown): Promise<boolean>;
export declare const authenticatorTypes: (user_id: string) => Promise<number[]>;
export declare const hasSmsFlag: (flags: unknown) => boolean;
export declare function smsPhone(user_id: string): Promise<string | null>;
export declare function setSmsFlag(user_id: string, enabled: boolean): Promise<boolean>;
export declare const redactPhone: (phone: string) => string;
export declare function assertionOptions(origin: string, credentials: SecurityKey[], userVerification?: string, mediation?: string): {
    challenge: string;
    options: string;
};
export declare function creationOptions(origin: string, user: User): Promise<{
    challenge: string;
    options: string;
}>;
export declare function verifyAttestation(credential: unknown, challenge: string, origin: string): {
    key_id: string;
    public_key: string;
    counter: number;
} | null;
export declare function findCredential(credential: unknown, user_id?: string): Promise<SecurityKey | null>;
export declare function verifyAssertion(credential: unknown, challenge: string, origin: string, key: SecurityKey, requireUserVerification?: boolean): Promise<boolean>;
export declare function mfaChallenge(req: Request, user_id: string): Promise<{
    ticket: string;
    methods: Record<string, unknown>[];
}>;
export declare const FAILED_CODE_ATTEMPTS = 20;
export declare const FAILED_CODE_WINDOW_SECONDS: number;
export declare function verifyMfaMethod(user_id: string, type: string, data: unknown, ticket: Ticket): Promise<boolean>;
export declare function hasRecentMfa(req: Request): boolean;
export declare function requireMfa(req: Request, opts?: {
    password?: unknown;
}): Promise<void>;
export declare function requireMfaIfEnabled(req: Request): Promise<void>;
export declare function issueRecentMfa(res: Response, user_id: string): string;
export declare function loginMfaResponse(req: Request, user: User, extra?: Record<string, unknown>): Promise<{
    user_id: string;
    token: null;
    mfa: boolean;
    sms: boolean;
    totp: boolean;
    backup: boolean;
    webauthn: string | null;
    ticket: string;
    login_instance_id: `${string}-${string}-${string}-${string}-${string}`;
} | null>;
export declare function emitUserUpdate(user_id: string): Promise<void>;
export declare function emitUserEvent(user_id: string, event: string, data: unknown): Promise<void>;
export declare function freshBackupCodes(user_id: string): Promise<BackupCode[]>;
export declare const serializeBackupCodes: (user_id: string, codes: BackupCode[]) => {
    user_id: string;
    code: string;
    consumed: boolean;
}[];
export declare const passwordMismatch: (field?: string) => ResponseError;
export declare function requireAccountPassword(req: Request): Promise<void>;
export declare function revokeSessions(user_id: string, except?: string): Promise<void>;
export declare function restartOtherSessions(req: Request): Promise<string>;
export declare const currentToken: (req: Request) => string;
export {};
//# sourceMappingURL=mfa.d.ts.map