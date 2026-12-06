import { BaseClass } from "./BaseClass";
export type AutomodActionRule = "hard_r" | "soft_a" | "word" | "name_blocklist" | "ip_limit" | "ip_account_limit" | "everyone_spam" | "mention_spam" | "flood" | "duplicate" | "link_spam" | "new_account_burst" | "join_raid" | "mention_raid" | "dm_raid" | "scam_link" | "duplicate_attachment" | "dm_spam" | "signup_bot" | "quarantine" | "verification_level" | "explicit_content";
export type AutomodActionSource = "message" | "message_edit" | "thread_name" | "channel_name" | "guild_name" | "report" | "registration" | "login" | "username" | "global_name" | "nick" | "guild_join" | "direct_message" | "friend_request" | "admin";
export type AutomodActionTaken = "suspend" | "delete" | "block" | "log" | "timeout" | "disable" | "federation_block" | "ban" | "hold" | "flag";
export declare class AutomodAction extends BaseClass {
    created_at: Date;
    user_id?: string | null;
    username?: string | null;
    rule: AutomodActionRule;
    list_id?: string | null;
    list_name?: string | null;
    term?: string | null;
    matched?: string | null;
    source: AutomodActionSource;
    action: AutomodActionTaken;
    excerpt: string;
    guild_id?: string | null;
    channel_id?: string | null;
    message_id?: string | null;
    report_id?: string | null;
    suspended_until?: Date | null;
    deleted_messages: number;
    violation_id?: string | null;
    incident_id?: string | null;
    reversed: boolean;
    reversed_at?: Date | null;
    reversed_by?: string | null;
    reversal?: "undo" | "not_a_match" | "false_positive" | null;
    would_action?: string | null;
    confirmed_at?: Date | null;
    confirmed_by?: string | null;
}
//# sourceMappingURL=AutomodAction.d.ts.map