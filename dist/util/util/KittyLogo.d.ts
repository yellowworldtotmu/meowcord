export declare class KittyLogo {
    static isSupported: boolean;
    private static iconCache;
    static initialise(): Promise<void>;
    static printLogo(): void;
    static printWithIcon(text?: string): void;
    private static writeIcon;
    private static checkSupport;
    private static writeImage;
}
export interface KittyImageMetadata {
    base64Data: string;
    width?: number;
    height?: number;
    widthPixels?: number;
    heightPixels?: number;
    addNewline?: boolean;
}
//# sourceMappingURL=KittyLogo.d.ts.map