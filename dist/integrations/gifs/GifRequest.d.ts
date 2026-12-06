export declare function requestGifJson<T>(url: string, provider: string): Promise<T>;
export declare function gifText(value: unknown, maximum?: number): value is string;
export declare function gifUrl(value: unknown): value is string;
export declare function gifDimension(value: unknown): value is number;
export declare function gifLimit(value: number | undefined, maximum: number): number;
//# sourceMappingURL=GifRequest.d.ts.map