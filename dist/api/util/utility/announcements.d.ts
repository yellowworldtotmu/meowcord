import { Message, User } from "@spacebar/database";
/** Deletes announcement dms for everyone, with their attachment files. */
export declare function deleteAnnouncementMessages(messages: Pick<Message, "id" | "channel_id">[]): Promise<void>;
export declare const serializeOfficial: (official: User) => {
    id: string;
    username: string;
    discriminator: string;
    global_name: string | null | undefined;
    avatar: string | null;
};
//# sourceMappingURL=announcements.d.ts.map