"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientAssetCompression = exports.clientAssetVersion = void 0;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_util_1 = require("node:util");
const node_zlib_1 = tslib_1.__importDefault(require("node:zlib"));
const brotli = (0, node_util_1.promisify)(node_zlib_1.default.brotliCompress);
const gzip = (0, node_util_1.promisify)(node_zlib_1.default.gzip);
const zstd = (0, node_util_1.promisify)(node_zlib_1.default.zstdCompress);
const encode = (body, encoding) => {
    if (encoding === "br")
        return brotli(body, { params: { [node_zlib_1.default.constants.BROTLI_PARAM_QUALITY]: 5 } });
    if (encoding === "zstd")
        return zstd(body, { params: { [node_zlib_1.default.constants.ZSTD_c_compressionLevel]: 6 } });
    return gzip(body, { level: 6 });
};
const clientAssetVersion = (stat) => [stat.dev, stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join(":");
exports.clientAssetVersion = clientAssetVersion;
class ClientAssetCompression {
    limits;
    encoder;
    entries = new Map();
    pending = new Map();
    bytes = 0;
    constructor(limits = {
        bytes: 16 * 1024 * 1024,
        entries: 16,
        sourceBytes: 8 * 1024 * 1024,
        inflight: 2,
    }, encoder = encode) {
        this.limits = limits;
        this.encoder = encoder;
    }
    async get(source, stat, encoding) {
        const key = `${source}:${encoding}`;
        const version = (0, exports.clientAssetVersion)(stat);
        const cached = this.entries.get(key);
        if (cached) {
            this.entries.delete(key);
            if (cached.version === version) {
                this.entries.set(key, cached);
                return cached.body;
            }
            this.bytes -= cached.body.length;
        }
        const pending = this.pending.get(key);
        if (pending?.version === version)
            return pending.body;
        if (pending || stat.size > this.limits.sourceBytes || this.pending.size >= this.limits.inflight)
            return null;
        const body = this.load(source, version, encoding);
        this.pending.set(key, { version, body });
        try {
            const compressed = await body;
            if (!compressed || compressed.length > this.limits.bytes || this.limits.entries < 1)
                return compressed;
            while (this.entries.size >= this.limits.entries || this.bytes + compressed.length > this.limits.bytes) {
                const oldest = this.entries.keys().next().value;
                if (oldest === undefined)
                    break;
                this.bytes -= this.entries.get(oldest).body.length;
                this.entries.delete(oldest);
            }
            this.entries.set(key, { version, body: compressed });
            this.bytes += compressed.length;
            return compressed;
        }
        finally {
            this.pending.delete(key);
        }
    }
    async load(source, version, encoding) {
        const file = await promises_1.default.open(source, "r");
        try {
            const stat = await file.stat();
            if ((0, exports.clientAssetVersion)(stat) !== version || stat.size > this.limits.sourceBytes)
                return null;
            const raw = Buffer.alloc(stat.size);
            let offset = 0;
            while (offset < raw.length) {
                const { bytesRead } = await file.read(raw, offset, raw.length - offset, offset);
                if (!bytesRead)
                    return null;
                offset += bytesRead;
            }
            if ((0, exports.clientAssetVersion)(await file.stat()) !== version)
                return null;
            const body = await this.encoder(raw, encoding);
            if ((0, exports.clientAssetVersion)(await promises_1.default.stat(source)) !== version)
                return null;
            return body;
        }
        finally {
            await file.close();
        }
    }
}
exports.ClientAssetCompression = ClientAssetCompression;
//# sourceMappingURL=ClientAssetCompression.js.map