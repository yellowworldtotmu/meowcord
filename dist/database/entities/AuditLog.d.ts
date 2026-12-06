import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { AuditLogChange, AuditLogEntry, AuditLogEvents } from "@spacebar/schemas";
type AuditLogInput = {
    guild_id: string;
    user_id: string;
    action_type: AuditLogEvents;
    target_id?: string | null;
    changes?: AuditLogChange[];
    options?: AuditLog["options"];
    reason?: string | string[];
};
export declare class AuditLog extends BaseClass {
    guild_id: string;
    target_id: string;
    user_id: string;
    user: User;
    action_type: AuditLogEvents;
    options?: {
        delete_member_days?: string;
        members_removed?: string;
        channel_id?: string;
        messaged_id?: string;
        message_id?: string;
        count?: string;
        id?: string;
        type?: string;
        role_name?: string;
        auto_moderation_rule_name?: string;
        auto_moderation_rule_trigger_type?: string;
    };
    changes: AuditLogChange[];
    reason?: string;
    static readonly channelKeys: string[];
    static readonly threadKeys: string[];
    static diff(before: object, after: object, keys: string[]): AuditLogChange[];
    static decodeReason(reason: string): string;
    static entry(entry: AuditLogInput): AuditLog;
    static log(entry: AuditLogInput): Promise<void | AuditLog>;
    static logMany(entries: AuditLogInput[]): Promise<void>;
    static logMessageDelete(guild_id: string, user_id: string, author_id: string, channel_id: string, reason?: string | string[]): Promise<void | AuditLog>;
    toAuditLogEntry(): AuditLogEntry;
}
export {};
//# sourceMappingURL=AuditLog.d.ts.map