"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tls = exports.TlsReader = void 0;
class TlsReader {
    buffer;
    offset = 0;
    constructor(buffer) {
        this.buffer = buffer;
    }
    get remaining() {
        return this.buffer.length - this.offset;
    }
    bytes(length) {
        if (length < 0 || this.offset + length > this.buffer.length)
            throw new Error("TLS read out of bounds");
        const out = this.buffer.subarray(this.offset, this.offset + length);
        this.offset += length;
        return out;
    }
    u8() {
        return this.bytes(1).readUInt8(0);
    }
    u16() {
        return this.bytes(2).readUInt16BE(0);
    }
    u32() {
        return this.bytes(4).readUInt32BE(0);
    }
    u64() {
        return this.bytes(8).readBigUInt64BE(0);
    }
    varint() {
        const first = this.buffer[this.offset];
        if (first === undefined)
            throw new Error("TLS read out of bounds");
        const prefix = first >> 6;
        if (prefix === 0)
            return this.u8() & 0x3f;
        if (prefix === 1)
            return this.u16() & 0x3fff;
        if (prefix === 2)
            return this.u32() & 0x3fffffff;
        throw new Error("Invalid MLS varint prefix");
    }
    opaque() {
        return this.bytes(this.varint());
    }
    vector(read) {
        const reader = new TlsReader(this.opaque());
        const items = [];
        while (reader.remaining > 0)
            items.push(read(reader));
        return items;
    }
    since(start) {
        return this.buffer.subarray(start, this.offset);
    }
}
exports.TlsReader = TlsReader;
exports.tls = {
    u8: (value) => Buffer.from([value]),
    u16: (value) => {
        const out = Buffer.alloc(2);
        out.writeUInt16BE(value);
        return out;
    },
    u32: (value) => {
        const out = Buffer.alloc(4);
        out.writeUInt32BE(value);
        return out;
    },
    u64: (value) => {
        const out = Buffer.alloc(8);
        out.writeBigUInt64BE(value);
        return out;
    },
    varint: (value) => {
        if (value < 0x40)
            return Buffer.from([value]);
        if (value < 0x4000)
            return exports.tls.u16(value | 0x4000);
        if (value < 0x40000000)
            return exports.tls.u32((value | 0x80000000) >>> 0);
        throw new Error("Value too large for an MLS varint");
    },
    opaque: (data) => {
        const bytes = typeof data === "string" ? Buffer.from(data) : data;
        return Buffer.concat([exports.tls.varint(bytes.length), bytes]);
    },
    vector: (items) => exports.tls.opaque(Buffer.concat(items)),
};
//# sourceMappingURL=Tls.js.map