import { Message, SavedMessage } from "@spacebar/database";
export declare const savedMessageRelations: {
    readonly author: true;
    readonly webhook: true;
    readonly application: true;
    readonly mentions: true;
    readonly mention_roles: true;
    readonly mention_channels: true;
    readonly sticker_items: true;
    readonly attachments: true;
    readonly channel: {
        readonly recipients: {
            readonly user: true;
        };
    };
};
export declare function canReadMessage(userId: string, message: Message): Promise<boolean>;
export declare function savedMessageResult(saved: SavedMessage, message: Message | null, userId: string): {
    message: import("../../../schemas").PublicMessage | null;
    save_data: {
        channel_id: string;
        message_id: string;
        saved_at: string;
        due_at: string | null;
        notes: string;
        guild_id: string | number;
        author_id: string | number;
        author_summary: string;
        channel_summary: string;
        message_summary: string;
    };
};
export declare function savedMessageResults(saved: SavedMessage[], userId: string): Promise<{
    message: import("../../../schemas").PublicMessage | null;
    save_data: {
        channel_id: string;
        message_id: string;
        saved_at: string;
        due_at: string | null;
        notes: string;
        guild_id: string | number;
        author_id: string | number;
        author_summary: string;
        channel_summary: string;
        message_summary: string;
    };
}[]>;
//# sourceMappingURL=SavedMessages.d.ts.map