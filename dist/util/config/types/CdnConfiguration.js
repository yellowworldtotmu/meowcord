"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageQuotaConfiguration = exports.CdnConfiguration = void 0;
const EndpointConfiguration_1 = require("./EndpointConfiguration");
class CdnConfiguration extends EndpointConfiguration_1.EndpointConfiguration {
    resizeHeightMax = 1000;
    resizeWidthMax = 1000;
    imagorServerUrl = null;
    proxyCacheHeaderSeconds = 60 * 60 * 24;
    maxAttachmentSize = 500 * 1024 * 1024;
    uploadDeadlineSeconds = 60;
    storageQuota = new StorageQuotaConfiguration();
}
exports.CdnConfiguration = CdnConfiguration;
class StorageQuotaConfiguration {
    instanceBytes = 100 * 1024 * 1024 * 1024;
    principalBytes = 10 * 1024 * 1024 * 1024;
    cacheBytes = 1024 * 1024 * 1024;
    instanceObjects = 100000;
    principalObjects = 10000;
    cacheObjects = 10000;
}
exports.StorageQuotaConfiguration = StorageQuotaConfiguration;
//# sourceMappingURL=CdnConfiguration.js.map