export declare class RgbValue {
    r: number;
    g: number;
    b: number;
    constructor(r: number, g: number, b: number);
    asHex(withSigil?: boolean): string;
    asAnsiEscapeSequence(): string;
}
export declare class ColorUtils {
    static cnv8To24(val: number): RgbValue;
}
export declare const ANSI_ESC = "\u001B";
export declare const ANSI_RESET = "\u001B[0m";
export declare const ANSI_SEQUENCE_PATTERN: RegExp;
export declare enum AnsiFormat {
    Normal = 0,
    Bold = 1,
    Underline = 4
}
export declare enum AnsiForeground {
    Gray = 30,
    Red = 31,
    Green = 32,
    Yellow = 33,
    Blue = 34,
    Pink = 35,
    Cyan = 36,
    White = 37
}
export declare enum AnsiBackground {
    FireflyDarkBlue = 40,
    Orange = 41,
    MarbleBlue = 42,
    GreyishTurquoise = 43,
    Gray = 44,
    Indigo = 45,
    LightGray = 46,
    White = 47
}
export interface AnsiStyle {
    format?: AnsiFormat | AnsiFormat[];
    foreground?: AnsiForeground;
    background?: AnsiBackground;
    foregroundRgb?: [number, number, number];
    backgroundRgb?: [number, number, number];
}
export declare function ansiSequence(codes: number[]): string;
export declare function styleAnsiText(text: string, style: AnsiStyle): string;
export declare function foregroundAnsiText(text: string, foreground: AnsiForeground, format?: AnsiFormat | AnsiFormat[]): string;
export declare function truecolorAnsiText(text: string, r: number, g: number, b: number, format?: AnsiFormat | AnsiFormat[]): string;
export declare function stripAnsiSequences(text: string): string;
export declare function containsAnsiSequences(text: string): boolean;
export declare function wrapAnsiCodeBlock(body: string): string;
//# sourceMappingURL=ColorUtils.d.ts.map