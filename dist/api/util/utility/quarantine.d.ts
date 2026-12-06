import { Rights } from "@spacebar/util";
export interface QuarantineSubject {
    user_id: string;
    federated?: boolean;
    bot?: boolean;
    system?: boolean;
    rights?: Rights;
}
export declare function quarantineUntil(subject: QuarantineSubject, guild_id?: string | null): Promise<number | null>;
export declare function enforceQuarantine(subject: QuarantineSubject, message: {
    content?: string | null;
    attachments?: number;
    embeds?: number;
    guild_id?: string | null;
    channel_id?: string | null;
}): Promise<void>;
export declare function enforceQuarantineDm(subject: QuarantineSubject): Promise<void>;
export declare function clearQuarantine(user_id: string): Promise<void>;
export declare function quarantinedAccounts(limit?: number): Promise<{
    id: string;
    username: string;
    global_name: string | null;
    avatar: string | null;
    discriminator: string;
    created_at: Date;
    ends_at: Date;
}[]>;
//# sourceMappingURL=quarantine.d.ts.map