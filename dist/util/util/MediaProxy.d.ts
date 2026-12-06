import { BaseMessageComponents, Embed } from "@spacebar/schemas";
export declare const verifyExternalPath: (hash: string, path: string) => boolean;
export declare const externalProxyPath: (url: URL) => string;
export declare const externalProxyUrl: (url: URL) => string;
export declare const videoFrameUrl: (url: URL) => string;
export declare const isEmbedPlayerUrl: (url?: string) => boolean;
export declare const guessMediaType: (url?: string) => string | undefined;
export declare const corsProxyUrl: (url: URL) => string;
export declare const isLocalMediaUrl: (url: string) => boolean;
export declare function proxyComponentsMedia(components: BaseMessageComponents[]): BaseMessageComponents[];
export declare function proxyEmbedMedia(embed: Embed): Embed;
//# sourceMappingURL=MediaProxy.d.ts.map