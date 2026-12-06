export declare function reserveVideoFrame(): (() => void) | null;
export declare function extractVideoFrame(input: Buffer, timeoutMs?: number, reserved?: boolean): Promise<Buffer | null>;
export declare const readVideoDimensions: (buf: Buffer) => {
    width: number;
    height: number;
} | undefined;
//# sourceMappingURL=VideoFrame.d.ts.map