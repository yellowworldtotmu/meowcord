"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storage = exports.useStorage = void 0;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const picocolors_1 = require("picocolors");
process.cwd();
let storage;
if (process.env.STORAGE_PROVIDER === "file" || !process.env.STORAGE_PROVIDER) {
    let location = process.env.STORAGE_LOCATION;
    if (location) {
        location = node_path_1.default.resolve(location);
    }
    else {
        location = node_path_1.default.join(process.cwd(), "files");
    }
    // TODO: move this to some start func, so it doesn't run when server is imported
    //console.log(`[CDN] storage location: ${bgCyan(`${black(location)}`)}`);
    if (!node_fs_1.default.existsSync(location))
        node_fs_1.default.mkdirSync(location);
    process.env.STORAGE_LOCATION = location;
    const { FileStorage } = require("./FileStorage");
    exports.storage = storage = new FileStorage();
}
else if (process.env.STORAGE_PROVIDER === "s3") {
    try {
        require("@aws-sdk/client-s3");
    }
    catch {
        console.error((0, picocolors_1.red)(`[CDN] AWS S3 SDK not installed. Please run 'bun add @aws-sdk/client-s3' to use the S3 storage provider.`));
        process.exit(1);
    }
    const region = process.env.STORAGE_REGION, bucket = process.env.STORAGE_BUCKET;
    if (!region) {
        console.error(`[CDN] You must provide a region when using the S3 storage provider.`);
        process.exit(1);
    }
    let endpoint = process.env.STORAGE_ENDPOINT;
    if (!endpoint) {
        endpoint = `https://s3.${region}.amazonaws.com`;
    }
    if (!bucket) {
        console.error(`[CDN] You must provide a bucket when using the S3 storage provider.`);
        process.exit(1);
    }
    // in the S3 provider, this should be the root path in the bucket
    let location = process.env.STORAGE_LOCATION;
    if (!location) {
        console.warn(`[CDN] STORAGE_LOCATION unconfigured for S3 provider, defaulting to the bucket root...`);
        location = undefined;
    }
    // if false, the bucket name is used as a subdomain
    const forcePathStyle = process.env.STORAGE_FORCE_PATH_STYLE === "true";
    if (process.env.STORAGE_FORCE_PATH_STYLE === undefined) {
        console.warn(`[CDN] STORAGE_FORCE_PATH_STYLE is not set for S3 provider; defaulting to virtual-hosted style. Set STORAGE_FORCE_PATH_STYLE=true to enable path-style addressing.`);
    }
    const { S3Storage } = require("./S3Storage");
    exports.storage = storage = new S3Storage(region, bucket, endpoint, forcePathStyle, location);
}
const { QuotaStorage } = require("./RuntimeQuotaStorage");
exports.storage = storage = new QuotaStorage(storage, process.env.STORAGE_PROVIDER === "s3"
    ? `s3:${process.env.STORAGE_ENDPOINT}:${process.env.STORAGE_BUCKET}:${process.env.STORAGE_LOCATION ?? ""}`
    : `file:${process.env.STORAGE_LOCATION}`);
const useStorage = (backend) => {
    exports.storage = storage = backend;
};
exports.useStorage = useStorage;
//# sourceMappingURL=Storage.js.map