"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonInput = exports.maxJsonInputBytes = void 0;
exports.maxJsonInputBytes = 128 * 1024 * 1024;
class JsonInput {
    limit;
    static maxActiveInputs = 1024;
    static activeInputs = 0;
    static retainedBytes = 0;
    value = "";
    bytes = 0;
    tail = 0;
    closed = false;
    constructor(limit = exports.maxJsonInputBytes) {
        this.limit = limit;
        if (JsonInput.activeInputs >= JsonInput.maxActiveInputs)
            throw Object.assign(new Error("JSON reader capacity exceeded"), { code: "JSON_QUEUE_FULL" });
        JsonInput.activeInputs++;
    }
    append(chunk) {
        if (this.closed)
            throw new Error("JSON input is closed");
        if (!chunk.length)
            return;
        const first = chunk.charCodeAt(0);
        const paired = this.tail >= 0xd800 && this.tail <= 0xdbff && first >= 0xdc00 && first <= 0xdfff;
        const bytes = this.bytes + Buffer.byteLength(chunk) - (paired ? 2 : 0);
        const added = bytes - this.bytes;
        if (bytes > this.limit || added > exports.maxJsonInputBytes - JsonInput.retainedBytes)
            throw Object.assign(new Error("JSON input byte capacity exceeded"), {
                code: "JSON_QUEUE_FULL",
            });
        JsonInput.retainedBytes += added;
        this.bytes = bytes;
        this.tail = chunk.charCodeAt(chunk.length - 1);
        this.value += chunk;
    }
    close() {
        if (this.closed)
            return;
        this.closed = true;
        JsonInput.activeInputs--;
        JsonInput.retainedBytes -= this.bytes;
        this.bytes = 0;
        this.tail = 0;
        this.value = "";
    }
}
exports.JsonInput = JsonInput;
//# sourceMappingURL=JsonInput.js.map