import zlib from "node:zlib";
declare class SyncStream {
    private readonly flag;
    private stream;
    private readonly errorKey;
    private readonly close;
    private readonly handle;
    private readonly handleClose;
    constructor(stream: zlib.ZstdCompress | zlib.ZstdDecompress, flag: number);
    process(data: Buffer | string): Buffer;
    destroy(): void;
}
export declare class ZstdStreamEncoder extends SyncStream {
    constructor(level?: number);
}
export declare class ZstdStreamDecoder extends SyncStream {
    constructor();
}
export {};
//# sourceMappingURL=ZstdStream.d.ts.map