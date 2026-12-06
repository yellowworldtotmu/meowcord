export declare const maxJsonInputBytes: number;
export declare class JsonInput {
    private readonly limit;
    private static readonly maxActiveInputs;
    private static activeInputs;
    private static retainedBytes;
    value: string;
    private bytes;
    private tail;
    private closed;
    constructor(limit?: number);
    append(chunk: string): void;
    close(): void;
}
//# sourceMappingURL=JsonInput.d.ts.map