export declare function snowflakeCursor(value: unknown, name: string): string | undefined;
export declare function cursorLimit(value: unknown, fallback: number, max: number): number;
export declare function searchText(value: unknown, max?: number): string;
export declare const likePattern: (text: string) => string;
export declare const MAX_LIST_OFFSET = 10000;
export declare function listOffset(value: unknown): number;
export declare const encodeCursor: (values: (string | number)[]) => string;
export declare function decodeCursor(value: unknown, length: number): (string | number)[] | undefined;
export declare function keysetClause(order: [string, "ASC" | "DESC"][], values: unknown[]): {
    sql: string;
    params: Record<string, unknown>;
};
export declare function cursorPage<T>(rows: T[], limit: number, key: (row: T) => string): {
    page: T[];
    next: string | null;
};
//# sourceMappingURL=adminCursor.d.ts.map