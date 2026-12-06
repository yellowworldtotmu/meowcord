export declare const SNOWFLAKE: RegExp;
export declare const CANONICAL: RegExp;
export declare const ID_MAP_KEYS: Set<string>;
export declare const isIdKey: (key: string) => boolean;
export type UserVisit = (user: Record<string, unknown>, originalId: string) => void;
export interface IdWalker {
    id: (value: string) => unknown;
    content?: (text: string) => string;
    user?: UserVisit;
}
export declare const looksLikeUser: (value: Record<string, unknown>) => boolean;
export declare const MAX_ID_DEPTH = 64;
export declare function walkIds<T>(value: T, walker: IdWalker): T;
export declare function collectOutgoingIds(value: unknown): Set<string>;
export declare function collectIncomingIds(value: unknown): Set<string>;
export declare function rewriteOutgoing<T>(value: T, toCanonical: Map<string, string>, ownInstance: string, user?: UserVisit): T;
export declare function rewriteIncoming<T>(value: T, toLocal: Map<string, string>, ownInstance: string, user?: UserVisit): T;
export declare const remoteHandle: (username: string, instance: string) => string;
export declare const REMOTE_PUBLIC_FLAGS: number;
export declare const remotePublicFlags: (value: unknown) => number;
export declare const sanitizeRemoteUser: (user: Record<string, unknown>) => {
    [x: string]: unknown;
};
export declare const stripHandle: (username: string, instance: string) => string;
export declare const translatePath: (path: string, map: (segment: string) => string | null) => string;
//# sourceMappingURL=Ids.d.ts.map