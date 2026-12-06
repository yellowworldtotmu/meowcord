import { ByteBudget } from "@spacebar/util";
export interface FederatedInstance {
    id: string;
    url: string;
}
export interface RemoteMediaTarget {
    instance: string;
    remoteId: string;
}
export interface RemoteMedia {
    body: Buffer;
    size: number;
    contentType: string;
    etag: string | null;
    lastModified: string | null;
}
export declare class FederationMediaError extends Error {
    status: number;
    retryAfter?: number | undefined;
    constructor(status: number, message: string, retryAfter?: number | undefined);
}
type RemoteLookup = (localId: string) => Promise<RemoteMediaTarget | null>;
type InstanceResolver = (id: string) => Promise<FederatedInstance | null>;
export declare const UPLOAD_FORWARD_BUDGET: number;
export declare const uploadForwards: ByteBudget;
export declare const federationMediaMaxFileSize: () => number;
export declare const federationMediaCacheSeconds: () => number;
export declare const homeCdnBase: () => string;
export declare const setRemoteLookup: (fn: RemoteLookup | null) => void;
export declare const setInstanceResolver: (fn: InstanceResolver | null) => void;
export declare const invalidateFederatedInstances: () => void;
export declare const federatedInstances: () => Promise<Map<string, FederatedInstance>>;
export declare const federatedInstance: (id: string) => Promise<FederatedInstance | null>;
export declare const rewriteRemoteMedia: <T>(value: T, instanceId: string) => Promise<T>;
export declare const remoteMediaFor: (localId: string) => Promise<RemoteMediaTarget | null>;
export declare const fetchRemoteMedia: (instanceId: string, pathname: string, search?: string) => Promise<RemoteMedia>;
export declare const clearFederationMediaCache: () => void;
export declare const rewriteUploadUrl: (remoteUploadUrl: string, instanceId: string, now?: number) => Promise<string | null>;
export declare const verifyUploadPath: (instanceId: string, token: string, path: string, now?: number) => boolean;
export declare const forwardedUpload: (uploadedFilename: string) => {
    size: number;
    sha256: string;
    at: number;
} | null;
export declare const federationUploadLimit: () => number;
export declare const forwardUpload: (instanceId: string, remoteUploadUrl: string, stream: AsyncIterable<Uint8Array | string> | Iterable<Uint8Array | string>, options?: {
    contentType?: string;
    contentLength?: number;
}) => Promise<{
    status: number;
    body: Buffer<ArrayBuffer>;
    contentType: string | null;
}>;
export {};
//# sourceMappingURL=federationMedia.d.ts.map