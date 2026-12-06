import { User } from "@spacebar/database";
import { Permissions, Rights } from "@spacebar/util";
import { AutomodSpamAction } from "@spacebar/util/config/types/AutomodConfiguration";
import { ContactKind, SpamDetector, SpamMessageRef } from "@spacebar/util/util/SpamDetector";
export declare const spamDetector: SpamDetector;
export declare function restoreSpamState(): Promise<void>;
export declare const ENCRYPTED_PLACEHOLDER = "\uD83D\uDD12 Encrypted message";
export interface SpamAccount {
    federated_instance?: string | null;
    created_at?: Date | string | null;
    verified?: boolean | null;
    rights?: string | null;
}
export declare const accountCreatedAt: (user_id: string, account?: SpamAccount | null) => number;
export declare function deleteSpamMessages(refs: SpamMessageRef[], retry?: boolean): Promise<number>;
export declare function blockFederatedUser(user_id: string, reason: string, actor_id?: string | null): Promise<string>;
export declare function unblockFederatedUser(user_id: string): Promise<void>;
export declare function applySpamAction(user: Pick<User, "id" | "federated_instance">, action: AutomodSpamAction, opts: {
    guild_ids: string[];
    reason: string;
    actor_id?: string | null;
}): Promise<{
    taken: AutomodSpamAction | "federation_block";
    until: Date | null;
}>;
export interface SpamCheck {
    user_id: string;
    channel: {
        id: string;
        guild_id?: string | null;
    };
    content?: string | null;
    message_id: string;
    permission?: Permissions;
    rights?: Rights;
    bot?: boolean;
    system?: boolean;
    edit?: boolean;
    encrypted?: boolean;
    attachments?: string[];
    source?: "friend_request" | "direct_message";
    account?: SpamAccount | null;
    knownRecipient?: boolean;
}
export declare function checkSpam(check: SpamCheck): Promise<void>;
export declare function logRestrictionOnce(key: string, windowMs?: number): boolean;
export interface ContactCheck {
    user_id: string;
    target_id: string;
    kind: ContactKind;
    rights?: Rights;
    bot?: boolean;
    system?: boolean;
    federated?: boolean;
    account?: SpamAccount | null;
}
export declare function checkContactSpam(check: ContactCheck): Promise<void>;
export interface AttachmentFact {
    hash: string | null;
    size: number;
}
export declare function messageAttachmentFacts(files: {
    buffer?: Buffer;
}[], declared: unknown[], user_id: string, channel_id: string): Promise<AttachmentFact[]>;
export declare const spamAttachmentHashes: (facts: AttachmentFact[]) => string[];
export declare function liftSpamMute(user_id: string): Promise<import("typeorm").DeleteResult>;
//# sourceMappingURL=spamGuard.d.ts.map