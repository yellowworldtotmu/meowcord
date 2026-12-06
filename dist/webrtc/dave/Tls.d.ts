export declare class TlsReader {
    readonly buffer: Buffer;
    offset: number;
    constructor(buffer: Buffer);
    get remaining(): number;
    bytes(length: number): Buffer<ArrayBufferLike>;
    u8(): number;
    u16(): number;
    u32(): number;
    u64(): bigint;
    varint(): number;
    opaque(): Buffer<ArrayBufferLike>;
    vector<T>(read: (reader: TlsReader) => T): T[];
    since(start: number): Buffer<ArrayBufferLike>;
}
export declare const tls: {
    u8: (value: number) => Buffer<ArrayBuffer>;
    u16: (value: number) => Buffer<ArrayBuffer>;
    u32: (value: number) => Buffer<ArrayBuffer>;
    u64: (value: bigint) => Buffer<ArrayBuffer>;
    varint: (value: number) => Buffer<ArrayBuffer>;
    opaque: (data: Buffer | string) => Buffer<ArrayBuffer>;
    vector: (items: Buffer[]) => Buffer<ArrayBuffer>;
};
//# sourceMappingURL=Tls.d.ts.map