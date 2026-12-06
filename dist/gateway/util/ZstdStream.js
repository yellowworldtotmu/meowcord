"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZstdStreamDecoder = exports.ZstdStreamEncoder = void 0;
const tslib_1 = require("tslib");
const node_zlib_1 = tslib_1.__importDefault(require("node:zlib"));
class SyncStream {
    flag;
    stream;
    errorKey;
    close;
    handle;
    handleClose;
    constructor(stream, flag) {
        this.flag = flag;
        this.stream = stream;
        this.errorKey = Object.getOwnPropertySymbols(stream).find((symbol) => symbol.toString().includes("kError"));
        this.close = this.stream.close;
        this.handle = this.stream._handle;
        this.handleClose = this.handle.close;
    }
    process(data) {
        const stream = this.stream;
        if (!stream)
            throw new Error("zstd stream is closed");
        const input = typeof data === "string" ? Buffer.from(data) : data;
        stream.close = () => undefined;
        this.handle.close = () => undefined;
        try {
            return Buffer.from(stream._processChunk(input, this.flag));
        }
        finally {
            stream.close = this.close;
            stream._handle = this.handle;
            this.handle.close = this.handleClose;
            stream.removeAllListeners("error");
            if (this.errorKey)
                stream[this.errorKey] = null;
        }
    }
    destroy() {
        const stream = this.stream;
        if (!stream)
            return;
        this.stream = null;
        stream.close();
    }
}
class ZstdStreamEncoder extends SyncStream {
    constructor(level = 6) {
        super(node_zlib_1.default.createZstdCompress({ params: { [node_zlib_1.default.constants.ZSTD_c_compressionLevel]: level } }), node_zlib_1.default.constants.ZSTD_e_flush);
    }
}
exports.ZstdStreamEncoder = ZstdStreamEncoder;
class ZstdStreamDecoder extends SyncStream {
    constructor() {
        super(node_zlib_1.default.createZstdDecompress(), node_zlib_1.default.constants.ZSTD_e_continue);
    }
}
exports.ZstdStreamDecoder = ZstdStreamDecoder;
//# sourceMappingURL=ZstdStream.js.map