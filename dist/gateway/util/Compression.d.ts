import { Deflate } from "fast-zlib";
import { ZstdStreamEncoder } from "./ZstdStream";
export declare const compressors: {
    deflate: () => Deflate;
    zstd: () => ZstdStreamEncoder | undefined;
};
//# sourceMappingURL=Compression.d.ts.map