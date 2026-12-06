export type ScamKind = "lookalike" | "homoglyph" | "gift_bait" | "qr_login" | "ip_logger" | "shortener" | "listed";
export interface ScamMatch {
    kind: ScamKind;
    host: string | null;
    brand: string | null;
    reason: string;
}
export interface ScamOptions {
    ownHosts?: string[];
    allowDomains?: string[];
    extraDomains?: string[];
    remoteDomains?: ReadonlySet<string>;
    newAccount?: boolean;
    lookalikes?: boolean;
    giftBait?: boolean;
    qrLogin?: boolean;
    ipLoggers?: boolean;
}
interface Brand {
    name: string;
    keywords: string[];
    official: string[];
}
export declare const SCAM_BRANDS: Brand[];
export declare const IP_LOGGER_DOMAINS: string[];
export declare const SHORTENER_DOMAINS: string[];
export declare function skeleton(text: string, keepSeparators?: boolean): string;
export declare function editDistance(a: string, b: string, limit?: number): number;
export declare function normalizeHost(host: string): string;
export declare const hostMatches: (host: string, domain: string) => boolean;
export interface LinkRef {
    raw: string;
    host: string;
    path: string;
}
export declare function extractLinks(content: string): LinkRef[];
export declare function findScamLink(content: string | null | undefined, options?: ScamOptions): ScamMatch | null;
export declare function parseScamList(body: string, max?: number): Set<string>;
export {};
//# sourceMappingURL=ScamLinks.d.ts.map