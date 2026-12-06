export declare const CLOUD_UPLOAD_TTL_MS: number;
export declare function sweepExpiredCloudUploads(now?: number, until?: number): Promise<void>;
export declare function startCloudUploadSweeper(): NodeJS.Timeout | undefined;
//# sourceMappingURL=CloudUploads.d.ts.map