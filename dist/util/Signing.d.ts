export declare class NewUrlUserSignatureData {
    ip?: string;
    userAgent?: string;
    constructor(data: NewUrlUserSignatureData);
}
export declare class NewUrlSignatureData extends NewUrlUserSignatureData {
    path?: string;
    url?: string;
    constructor(data: NewUrlSignatureData);
}
export declare class UrlSignatureData extends NewUrlSignatureData {
    issuedAt: string;
    expiresAt: string;
    constructor(data: UrlSignatureData);
}
export declare class UrlSignResult {
    path: string;
    hash: string;
    issuedAt: string;
    expiresAt: string;
    constructor(data: Partial<UrlSignResult>);
    applyToUrl(url: URL | string): URL;
    static fromUrl(url: URL | string): UrlSignResult;
}
export declare const getUrlSignature: (data: NewUrlSignatureData) => UrlSignResult;
export declare const isExpired: (data: UrlSignResult | UrlSignatureData) => boolean;
export declare const isRequestSignature: (value: unknown) => boolean;
export declare const hasValidSignature: (req: NewUrlUserSignatureData, sig: UrlSignResult) => boolean;
//# sourceMappingURL=Signing.d.ts.map