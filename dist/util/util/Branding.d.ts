import { Response } from "express";
export { APP_THEME_COLOR, BRAND_COLOR, INSTANCE_ICON_PATH, INSTANCE_WHISKERS_PATH, placeholderAvatarSvg, qrLogoSvg, } from "./BrandMarkup";
export declare const DEFAULT_FAVICON_FILE: string;
export declare const DEFAULT_ICON_FILE: string;
export type BrandImage = {
    url: string;
} | {
    file: string;
};
export declare const resolveBrandImage: (value?: string | null) => BrandImage | null;
export declare const instanceIcon: () => BrandImage | null;
export declare const instanceLogo: () => BrandImage | null;
export declare const instanceName: () => string;
export declare const helpUrl: () => string | null;
export declare const brandImageUrls: () => {
    icon: string | null;
    logo: string | null;
};
export declare const instanceIconTile: () => string;
export declare const brandPage: (html: string) => string;
export declare const sendBrandImage: (res: Response, image: BrandImage, cacheControl?: string) => void;
export declare const instanceIconDataUri: () => Promise<string | null>;
export declare const wordmarkSvg: (box?: [number, number], iconUri?: string | null) => string;
export declare const appIconPng: (size: number) => Promise<Buffer<ArrayBufferLike> | null>;
export declare const appIconUrl: (size: number) => string;
declare const EMAIL_IMAGE_SIDES: {
    icon: number;
    wordmark: number;
};
export type EmailImage = keyof typeof EMAIL_IMAGE_SIDES;
export declare const emailImageSource: (kind: EmailImage) => BrandImage | null;
export declare const emailImagePng: (kind: EmailImage) => Promise<Buffer<ArrayBufferLike> | null>;
export declare const emailImageUrls: () => {
    icon: string;
    logo: string | null;
};
export declare const appManifest: () => {
    id: string;
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    background_color: string;
    theme_color: string;
    icons: {
        src: string;
        sizes: string;
        type: string;
        purpose: string;
    }[];
};
export declare const defaultAvatarSvg: (index: number) => string;
//# sourceMappingURL=Branding.d.ts.map