import { JsonSerializerOptions } from "./JsonSerializerOptions";
import { ReadStream, WriteStream } from "node:fs";
export declare class JsonSerializer {
    static Serialize<T>(value: T, opts?: JsonSerializerOptions): string;
    static SerializeAsync<T>(value: T, opts?: JsonSerializerOptions): Promise<string>;
    static Deserialize<T>(json: string, opts?: JsonSerializerOptions): T;
    static DeserializeAsync<T>(json: string | ReadableStream | ReadStream, opts?: JsonSerializerOptions): Promise<T>;
    private static textChunks;
    private static DeserializeAsyncReadableStream;
    private static DeserializeAsyncReadStream;
    private static DeserializeText;
    private static CancelInput;
    static DeserializeAsyncEnumerable<T>(json: string | ReadStream | ReadableStream, opts?: JsonSerializerOptions): AsyncGenerator<T, void, unknown>;
    private static SerializeItems;
    static SerializeAsyncEnumerableToStringAsync<T>(items: AsyncIterable<T>, opts?: JsonSerializerOptions): Promise<string>;
    static SerializeAsyncEnumerableAsync<T>(items: AsyncIterable<T>, stream: WriteStream | WritableStream, opts?: JsonSerializerOptions): Promise<void>;
    private static SerializeAsyncEnumerableToWritableStreamAsync;
    private static SerializeAsyncEnumerableToWriteStreamAsync;
}
//# sourceMappingURL=JsonSerializer.d.ts.map