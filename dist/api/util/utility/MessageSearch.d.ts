import { Channel, Message } from "@spacebar/database";
export type MessageSearchQuery = Record<string, unknown>;
export declare const SEARCH_COUNT_CAP = 10000;
export declare function getSearchableChannels(userId: string, guildId: string | undefined, channelIds: string[]): Promise<Channel[]>;
export declare function searchMessages(userId: string, channels: Channel[], query: MessageSearchQuery): Promise<{
    messages: Message[];
    total_results: number;
}>;
export declare function searchResponse(userId: string, result: {
    messages: Message[];
    total_results: number;
}): {
    analytics_id: null;
    doing_deep_historical_index: boolean;
    total_results: number;
    messages: {
        id: import("@spacebar/schemas").Snowflake;
        channel_id: import("@spacebar/schemas").Snowflake;
        lobby_id?: import("@spacebar/schemas").Snowflake;
        author: import("@spacebar/schemas").PartialUser;
        content: string;
        timestamp: string;
        edited_timestamp: string | null;
        tts: boolean;
        mention_everyone: boolean;
        mentions: import("@spacebar/schemas").PartialUser[];
        mention_roles: import("@spacebar/schemas").Snowflake[];
        mention_channels?: import("@spacebar/schemas").PublicChannel[];
        attachments: import("@spacebar/schemas").PublicAttachment[];
        embeds: import("@spacebar/schemas").Embed[];
        reactions?: import("@spacebar/schemas").PublicReaction[];
        nonce?: number | string;
        pinned: boolean;
        webhook_id?: import("@spacebar/schemas").Snowflake;
        type: number;
        activity?: import("@spacebar/schemas").MessageActivity;
        application_id?: import("@spacebar/schemas").Snowflake;
        flags: number;
        message_reference?: import("@spacebar/schemas").MessageReference;
        referenced_message?: import("@spacebar/schemas").PublicMessage | null;
        message_snapshots?: import("@spacebar/schemas").MessageSnapshot[];
        call?: import("@spacebar/schemas").MessageCall;
        thread?: import("@spacebar/schemas").PublicChannel;
        components: import("@spacebar/schemas").MessageComponent[];
        stickers?: import("@spacebar/database").Sticker[];
        poll?: import("@spacebar/schemas").Poll;
        changelog_id?: import("@spacebar/schemas").Snowflake;
        potions?: import("@spacebar/schemas").Potion[];
        shared_client_theme?: import("@spacebar/schemas").SharedClientTheme;
        webhook: import("@spacebar/schemas").PublicMessageWebhook;
        encrypted?: import("@spacebar/schemas").E2eeEnvelope;
        soundboard_sounds?: import("@spacebar/schemas").MessageSoundboardSound[];
        hit: boolean;
    }[][];
    threads: never[];
    members: never[];
};
export declare function searchTabs(userId: string, channels: Channel[], body: {
    tabs?: Record<string, MessageSearchQuery>;
    include_nsfw?: boolean;
}): Promise<{
    tabs: Record<string, unknown>;
    analytics_id: null;
    doing_deep_historical_index: boolean;
}>;
//# sourceMappingURL=MessageSearch.d.ts.map