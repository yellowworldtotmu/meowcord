import { NextFunction, Request, Response } from "express";
import { User } from "@spacebar/database";
type Raw = Record<string, unknown>;
export interface RelayFile {
    field: string;
    filename: string;
    content_type: string;
    data: string;
}
export interface RelayRequest {
    actor: string;
    method: string;
    path: string;
    query?: Record<string, string | string[]> | null;
    body?: unknown;
    files?: RelayFile[];
    profile?: unknown;
    authorship?: string;
}
export interface RelayResponse {
    status: number;
    body: unknown;
    headers: Record<string, string>;
}
export declare function assertGuildFederated(guild_id: string | undefined | null, shadow: string, requireMember?: boolean): Promise<void>;
export declare function loopback(port: number, user_id: string, method: string, path: string, body?: unknown, files?: RelayFile[], extraHeaders?: Record<string, string>): Promise<RelayResponse>;
export declare function executeRelay(req: Request, sender: string, raw: Raw): Promise<{
    status: number;
    headers: Record<string, string>;
    body: {} | null | undefined;
}>;
interface RelayPlan {
    instance: string;
    kind: "guild" | "channel" | "user" | "leave" | "report";
    id: string;
}
export declare function mutualFriendIds(viewer: string, target: string, relayed?: unknown[]): Promise<string[]>;
export declare function remoteMutualFriends(viewer_id: string, target_id: string): Promise<any[]>;
export declare function mergeRemoteProfile(viewer: string, target: string, profile: Raw, query: Record<string, string | undefined>): Promise<void>;
export declare function plaintextToPrivateMirror(method: string, segments: string[], plan: RelayPlan, body: unknown): Promise<boolean>;
export declare function homeRelay(req: Request, res: Response, next: NextFunction): Promise<void | Response<any, Record<string, any>>>;
export declare const relayToHost: (instance: string, actor: User, method: string, path: string, body?: unknown, query?: Record<string, string[]>) => Promise<{
    status: number;
    headers: Record<string, string>;
    body: {} | null;
}>;
export {};
//# sourceMappingURL=federationRelay.d.ts.map