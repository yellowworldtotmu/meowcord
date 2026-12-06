"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compressors = void 0;
const fast_zlib_1 = require("fast-zlib");
const ZstdStream_1 = require("./ZstdStream");
exports.compressors = {
    deflate: () => new fast_zlib_1.Deflate(),
    zstd: () => new ZstdStream_1.ZstdStreamEncoder(6),
};
//# sourceMappingURL=Compression.js.map