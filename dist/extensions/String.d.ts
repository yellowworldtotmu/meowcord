export declare function trimSpecial(str?: string): string;
export declare function normalizeLineEndings(str?: string): string;
/**
 * Capitalizes the first letter of a string.
 * @param str The string to capitalize.
 * @returns The capitalized string.
 */
export declare function capitalize(str: string): string;
export declare function centerString(str: string, len: number): string;
export declare function stringGlobToRegexp(str: string, flags?: string): RegExp;
export declare function stringCheckLength(str: string, min: number, max: number, key: string): void;
export declare function generateCode(): string;
export declare class StringLengthOutOfBoundsException extends RangeError {
    min: number;
    max: number;
    key: string;
    value: string;
    constructor(opts: {
        min: number;
        max: number;
        key: string;
        value: string;
    });
}
//# sourceMappingURL=String.d.ts.map