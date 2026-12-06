import { Stats } from "node:fs";
type Encoder = (body: Buffer, encoding: string) => Promise<Buffer>;
export declare const clientAssetVersion: (stat: Stats) => string;
export declare class ClientAssetCompression {
    private limits;
    private encoder;
    private entries;
    private pending;
    private bytes;
    constructor(limits?: {
        bytes: number;
        entries: number;
        sourceBytes: number;
        inflight: number;
    }, encoder?: Encoder);
    get(source: string, stat: Stats, encoding: string): Promise<Buffer | null>;
    private load;
}
export {};
//# sourceMappingURL=ClientAssetCompression.d.ts.map