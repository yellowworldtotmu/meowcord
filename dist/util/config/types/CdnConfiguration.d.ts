import { EndpointConfiguration } from "./EndpointConfiguration";
export declare class CdnConfiguration extends EndpointConfiguration {
    resizeHeightMax: number;
    resizeWidthMax: number;
    imagorServerUrl: string | null;
    proxyCacheHeaderSeconds: number;
    maxAttachmentSize: number;
    uploadDeadlineSeconds: number;
    storageQuota: StorageQuotaConfiguration;
}
export declare class StorageQuotaConfiguration {
    instanceBytes: number;
    principalBytes: number;
    cacheBytes: number;
    instanceObjects: number;
    principalObjects: number;
    cacheObjects: number;
}
//# sourceMappingURL=CdnConfiguration.d.ts.map