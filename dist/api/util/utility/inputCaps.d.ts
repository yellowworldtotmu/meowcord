export declare const tooLong: (field: string, max: number) => import("@spacebar/util/util/FieldError").FieldError;
export declare function assertMaxLength(field: string, value: unknown, max: number, maxItems?: number): void;
export declare function assertMaxLengths(source: unknown, limits: Record<string, number>): void;
export declare const GIF_QUERY_LIMITS: {
    q: number;
    locale: number;
    media_format: number;
    provider: number;
};
//# sourceMappingURL=inputCaps.d.ts.map