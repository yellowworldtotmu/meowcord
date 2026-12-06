import * as cheerio from "cheerio";
import { EmbedCache, Message } from "@spacebar/database";
import { Embed, EmbedImage, UnfurledMediaItem } from "@spacebar/schemas";
export declare function getDefaultFetchOptions(): RequestInit;
export declare const getProxyUrl: (url: URL, _width: number, _height: number) => string;
export declare const getMetaDescriptions: (text: string) => {
    type: string | undefined;
    title: string;
    provider_name: string | undefined;
    author: string | undefined;
    description: string | undefined;
    image: string | undefined;
    image_fallback: string | undefined;
    video_fallback: string | undefined;
    width: number | undefined;
    height: number | undefined;
    url: string | undefined;
    youtube_embed: string | undefined;
    video: string | undefined;
    video_type: string | undefined;
    video_width: number | undefined;
    video_height: number | undefined;
    refresh: string | undefined;
    site_name: string | undefined;
    card: string | undefined;
    theme_color: string | undefined;
    $: cheerio.CheerioAPI;
};
export declare const pageVideo: (page: URL, metas: Pick<ReturnType<typeof getMetaDescriptions>, "video" | "video_type" | "video_width" | "video_height">) => EmbedImage | undefined;
type FxTwitterMedia = {
    type: string;
    url: string;
    thumbnail_url?: string;
    width: number;
    height: number;
    variants?: {
        url: string;
        bitrate?: number;
        content_type: string;
    }[];
};
type FxTwitterStatus = {
    url: string;
    text: string;
    created_timestamp: number;
    likes: number;
    retweets: number;
    replies: number;
    author: {
        name: string;
        screen_name: string;
        url: string;
        avatar_url?: string;
    };
    media?: {
        all?: FxTwitterMedia[];
    };
};
export declare const fxTwitterStatusEmbed: (tweet: FxTwitterStatus) => Embed;
export declare const EmbedHandlers: {
    [key: string]: (url: URL) => Promise<Embed | Embed[] | null>;
};
export declare function getMessageContentUrls(message: Message): RegExpMatchArray | [];
export declare function dropDuplicateCacheEntries(entries: EmbedCache[]): Promise<EmbedCache[]>;
export declare function getOrUpdateEmbedCache(urls: string[], cb?: (url: string, embeds: Embed[]) => Promise<void>): Promise<EmbedCache[]>;
export declare function unfurlComponentMedia(media: UnfurledMediaItem): Promise<UnfurledMediaItem>;
export declare function fillComponentMedia(message: Message): Promise<Message>;
export declare function fillMessageUrlEmbeds(message: Message): Promise<Message>;
export {};
//# sourceMappingURL=EmbedHandlers.d.ts.map