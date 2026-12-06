"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonSerializer = void 0;
const JsonWorkerPool_1 = require("./JsonWorkerPool");
const node_fs_1 = require("node:fs");
const node_stream_1 = require("node:stream");
const promises_1 = require("node:stream/promises");
const JsonArray_1 = require("./JsonArray");
const JsonInput_1 = require("./JsonInput");
const workerPool = new JsonWorkerPool_1.JsonWorkerPool();
// noinspection JSUnusedLocalSymbols - TODO: implement options
class JsonSerializer {
    static Serialize(value, opts) {
        return JSON.stringify(value);
    }
    static async SerializeAsync(value, opts) {
        return (await workerPool.request("serialize", value));
    }
    static Deserialize(json, opts) {
        return JSON.parse(json);
    }
    static async DeserializeAsync(json, opts) {
        if (json instanceof ReadableStream)
            return this.DeserializeAsyncReadableStream(json, opts);
        if (json instanceof node_fs_1.ReadStream)
            return this.DeserializeAsyncReadStream(json, opts);
        return (await workerPool.request("deserialize", json));
    }
    static async *textChunks(stream) {
        const decoder = new TextDecoder("utf-8", { fatal: true });
        if (stream instanceof ReadableStream) {
            const reader = stream.getReader();
            let completed = false;
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) {
                        completed = true;
                        break;
                    }
                    yield typeof value === "string" ? decoder.decode() + value : decoder.decode(value, { stream: true });
                }
                yield decoder.decode();
            }
            finally {
                if (!completed)
                    await reader.cancel().catch(() => { });
                reader.releaseLock();
            }
        }
        else {
            let completed = false;
            try {
                for await (const chunk of stream.iterator({ destroyOnReturn: false }))
                    yield typeof chunk === "string" ? decoder.decode() + chunk : decoder.decode(chunk, { stream: true });
                const tail = decoder.decode();
                completed = true;
                yield tail;
            }
            finally {
                if (!completed)
                    stream.destroy();
                const cleanup = (0, promises_1.finished)(stream, { cleanup: true });
                if (completed)
                    await cleanup;
                else
                    await cleanup.catch(() => { });
            }
        }
    }
    static async DeserializeAsyncReadableStream(jsonStream, opts) {
        return this.DeserializeText(jsonStream, opts);
    }
    static async DeserializeAsyncReadStream(jsonStream, opts) {
        return this.DeserializeText(jsonStream, opts);
    }
    static async DeserializeText(jsonStream, opts) {
        let input;
        try {
            input = new JsonInput_1.JsonInput();
        }
        catch (error) {
            await this.CancelInput(jsonStream);
            throw error;
        }
        try {
            for await (const chunk of this.textChunks(jsonStream))
                input.append(chunk);
            return await this.DeserializeAsync(input.value, opts);
        }
        finally {
            input.close();
        }
    }
    static async CancelInput(stream) {
        if (stream instanceof node_fs_1.ReadStream) {
            stream.destroy();
            await (0, promises_1.finished)(stream, { cleanup: true }).catch(() => { });
        }
        else
            await stream.cancel().catch(() => { });
    }
    static async *DeserializeAsyncEnumerable(json, opts) {
        if (json instanceof ReadableStream || json instanceof node_fs_1.ReadStream) {
            try {
                return yield* (0, JsonArray_1.parseJsonArray)(this.textChunks(json), (value) => this.DeserializeAsync(value, opts));
            }
            catch (error) {
                await this.CancelInput(json);
                throw error;
            }
        }
        const array = await this.DeserializeAsync(json, opts);
        if (!Array.isArray(array))
            throw new TypeError("Expected a JSON array");
        yield* array;
    }
    static async *SerializeItems(items, opts) {
        yield "[";
        let first = true;
        for await (const item of items) {
            const encoded = typeof item === "function" || typeof item === "symbol" ? "null" : ((await this.SerializeAsync(item, opts)) ?? "null");
            yield (first ? "" : ",") + encoded;
            first = false;
        }
        yield "]";
    }
    static async SerializeAsyncEnumerableToStringAsync(items, opts) {
        let jsonData = "";
        for await (const chunk of this.SerializeItems(items, opts))
            jsonData += chunk;
        return jsonData;
    }
    static async SerializeAsyncEnumerableAsync(items, stream, opts) {
        if (stream instanceof WritableStream)
            return this.SerializeAsyncEnumerableToWritableStreamAsync(items, stream, opts);
        if (stream instanceof node_fs_1.WriteStream)
            return this.SerializeAsyncEnumerableToWriteStreamAsync(items, stream, opts);
        throw new TypeError("Expected a writable JSON stream");
    }
    static async SerializeAsyncEnumerableToWritableStreamAsync(items, stream, opts) {
        const writer = stream.getWriter();
        const encoder = new TextEncoder();
        try {
            for await (const chunk of this.SerializeItems(items, opts))
                await writer.write(encoder.encode(chunk));
            await writer.close();
        }
        catch (error) {
            await writer.abort(error).catch(() => { });
            throw error;
        }
        finally {
            writer.releaseLock();
        }
    }
    static async SerializeAsyncEnumerableToWriteStreamAsync(items, stream, opts) {
        await (0, promises_1.pipeline)(node_stream_1.Readable.from(this.SerializeItems(items, opts), { objectMode: false, highWaterMark: 1 }), stream);
    }
}
exports.JsonSerializer = JsonSerializer;
//# sourceMappingURL=JsonSerializer.js.map