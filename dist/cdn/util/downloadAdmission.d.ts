import { Readable } from "node:stream";
export declare const PREVIEW_INPUT_LIMIT: number;
export declare function admitDownload(): () => void;
export declare function admitPreview(size: number): () => void;
export declare function inspectDownload(stream: Readable, size: number): Promise<{
    prefix: Buffer<ArrayBuffer>;
    stream: Readable;
}>;
//# sourceMappingURL=downloadAdmission.d.ts.map