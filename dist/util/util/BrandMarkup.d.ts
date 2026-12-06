export declare const INSTANCE_ICON_PATH = "M2.5 9.5C2.5 7.5 3 4.5 4.2 3.2C4.8 2.6 5.6 2.7 6.1 3.2L8.6 5.8C10.8 5.3 13.2 5.3 15.4 5.8L17.9 3.2C18.4 2.7 19.2 2.6 19.8 3.2C21 4.5 21.5 7.5 21.5 9.5L21.5 13.5C21.5 18.2 17.5 20.8 12 20.8C6.5 20.8 2.5 18.2 2.5 13.5ZM6.5 13a1.9 2.5 0 1 0 3.8 0a1.9 2.5 0 1 0 -3.8 0ZM13.7 13a1.9 2.5 0 1 0 3.8 0a1.9 2.5 0 1 0 -3.8 0Z";
export declare const INSTANCE_WHISKERS_PATH = "M3.779 14.08L0.879 13.08A0.55 0.55 0 0 0 0.521 14.12L3.421 15.12A0.55 0.55 0 0 0 3.779 14.08ZM3.444 16.073L0.744 16.873A0.55 0.55 0 0 0 1.056 17.927L3.756 17.127A0.55 0.55 0 0 0 3.444 16.073ZM20.579 15.12L23.479 14.12A0.55 0.55 0 0 0 23.121 13.08L20.221 14.08A0.55 0.55 0 0 0 20.579 15.12ZM20.244 17.127L22.944 17.927A0.55 0.55 0 0 0 23.256 16.873L20.556 16.073A0.55 0.55 0 0 0 20.244 17.127Z";
export declare const BRAND_COLOR = "#7B5CFF";
export declare const APP_THEME_COLOR = "#121214";
export declare const escapeXml: (text: string) => string;
export declare const iconTileMarkup: (iconUrl: string | null) => string;
export declare const brandPageMarkup: (html: string, name: string, iconUrl: string | null) => string;
export declare const wordmarkMarkup: (name: string, box?: [number, number], iconUri?: string | null) => string;
export declare const qrLogoSvg: (iconUri?: string | null) => string;
export declare const placeholderAvatarSvg: (size: number, background: string, foreground: string, iconUri?: string | null) => string;
export declare const BRANDED_CLIENT_ASSETS: Record<string, {
    wordmark?: boolean;
    svg: (name: string, iconUri: string | null) => string;
}>;
//# sourceMappingURL=BrandMarkup.d.ts.map