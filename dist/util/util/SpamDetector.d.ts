import type { AutomodSpamAction, AutomodSpamConfiguration } from "../config/types/AutomodConfiguration";
export type SpamRule = "everyone_spam" | "mention_spam" | "flood" | "duplicate" | "link_spam" | "new_account_burst" | "duplicate_attachment" | "dm_spam" | "scam_link";
export declare const SPAM_RULES: SpamRule[];
export type ContactKind = "dm" | "friend";
export interface ContactInput {
    user_id: string;
    target_id: string;
    kind: ContactKind;
    accountCreatedAt: number;
    at?: number;
}
export declare const SPAM_ACTION_ORDER: AutomodSpamAction[];
export declare const strongerSpamAction: (a: AutomodSpamAction, b: AutomodSpamAction) => AutomodSpamAction;
export declare function escalateSpamAction(action: AutomodSpamAction): AutomodSpamAction;
export interface SpamInput {
    id: string;
    user_id: string;
    channel_id: string;
    guild_id?: string | null;
    content?: string | null;
    at?: number;
    accountCreatedAt: number;
    canMentionEveryone: boolean;
    moderator: boolean;
    dm: boolean;
    edit?: boolean;
    attachments?: string[];
    ignoredLinkHosts?: readonly string[];
    knownRecipient?: boolean;
}
export interface SpamMessageRef {
    id: string;
    user_id: string;
    channel_id: string;
    guild_id: string | null;
}
export interface SpamHit {
    rule: SpamRule;
    action: AutomodSpamAction;
    users: string[];
    messages: SpamMessageRef[];
    repeat: boolean;
    detail: Record<string, number>;
    term?: string;
    wouldAction?: AutomodSpamAction;
}
export declare const countSpamMentions: (content: string) => number;
export declare const hasEveryoneMention: (content: string) => boolean;
export declare const hasInviteLink: (content: string) => boolean;
export declare const countLinks: (content: string) => number;
export declare function withoutIgnoredLinks(content: string, ignored?: readonly string[]): string;
export declare function spamFingerprint(content: string | null | undefined): {
    exact: string;
    loose: string;
};
export declare class SpamDetector {
    private users;
    private contents;
    private contacts;
    private cooldowns;
    private lastSweep;
    reset(): void;
    get size(): {
        users: number;
        contents: number;
        contacts: number;
        cooldowns: number;
    };
    hasContact(user_id: string, kind: ContactKind, target_id: string): boolean;
    recentContacts(user_id: string, kind: ContactKind, windowMs: number, now?: number): number;
    contact(input: ContactInput, config: AutomodSpamConfiguration): SpamHit[];
    recentSameContent(user_id: string, guild_id: string | null | undefined, content: string, windowMs: number, now?: number, except?: string): number;
    forget(user_id: string): void;
    inspect(input: SpamInput, config: AutomodSpamConfiguration): SpamHit[];
    private burstOf;
    private isOlder;
    private bestGroup;
    private hit;
    private finish;
    private horizon;
    private sweep;
}
//# sourceMappingURL=SpamDetector.d.ts.map