export interface Embed {
    /**
     * @maxLength 256
     */
    title?: string;
    type?: EmbedType;
    /**
     * @maxLength 4096
     */
    description?: string;
    /**
     * @maxLength 2048
     */
    url?: string;
    timestamp?: Date;
    color?: number;
    footer?: {
        /**
         * @maxLength 2048
         */
        text: string;
        /**
         * @maxLength 2048
         */
        icon_url?: string;
        /**
         * @maxLength 2048
         */
        proxy_icon_url?: string;
    };
    image?: EmbedImage;
    thumbnail?: EmbedImage;
    video?: EmbedImage;
    provider?: {
        /**
         * @maxLength 256
         */
        name?: string;
        /**
         * @maxLength 2048
         */
        url?: string;
    };
    author?: {
        /**
         * @maxLength 256
         */
        name?: string;
        /**
         * @maxLength 2048
         */
        url?: string;
        /**
         * @maxLength 2048
         */
        icon_url?: string;
        /**
         * @maxLength 2048
         */
        proxy_icon_url?: string;
    };
    /**
     * @maxItems 25
     */
    fields?: {
        /**
         * @maxLength 256
         */
        name: string;
        /**
         * @maxLength 1024
         */
        value: string;
        inline?: boolean;
    }[];
}
/**
 * @maxItems 10
 */
export type EmbedList = Embed[];
export declare enum EmbedType {
    rich = "rich",
    image = "image",
    video = "video",
    gifv = "gifv",
    article = "article",
    link = "link",
    poll_result = "poll_result",
    auto_moderation_message = "auto_moderation_message",
    auto_moderation_notification = "auto_moderation_notification"
}
export interface EmbedImage {
    /**
     * @maxLength 2048
     */
    url?: string;
    /**
     * @maxLength 2048
     */
    proxy_url?: string;
    height?: number;
    width?: number;
    /**
     * @maxLength 255
     */
    content_type?: string;
}
//# sourceMappingURL=Embeds.d.ts.map