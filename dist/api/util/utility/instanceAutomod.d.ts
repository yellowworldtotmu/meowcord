import { AutomodAction, AutomodActionRule, AutomodActionSource, AutomodActionTaken, User } from "@spacebar/database";
import { AutomodMatch } from "@spacebar/util/util/SlurMatcher";
export declare const NAME_SOURCES: AutomodActionSource[];
export declare function instanceAutomodMatch(text: string | null | undefined, names?: boolean): AutomodMatch | null;
export declare function recordAutomodAction(entry: {
    user_id?: string | null;
    username?: string | null;
    rule: AutomodActionRule;
    match?: AutomodMatch | null;
    term?: string | null;
    source: AutomodActionSource;
    action: AutomodActionTaken;
    text?: string;
    guild_id?: string | null;
    channel_id?: string | null;
    message_id?: string | null;
    report_id?: string | null;
    suspended_until?: Date | null;
    violation_id?: string | null;
    incident_id?: string | null;
    deleted_messages?: number;
    would_action?: string | null;
}): Promise<AutomodAction>;
export declare function revokeUserSessions(user_id: string, origin: string): Promise<void>;
export declare function deleteAllUserMessages(user_id: string): Promise<number>;
export declare const isSuspended: (user: Pick<User, "suspended_until">, now?: Date) => boolean;
export declare function applyAutomodMatch(opts: {
    user_id: string;
    match: AutomodMatch;
    text: string;
    source: AutomodActionSource;
    guild_id?: string | null;
    channel_id?: string | null;
    message_id?: string | null;
    report_id?: string | null;
}): Promise<{
    action: AutomodActionTaken;
    entry: AutomodAction | null;
    blocked: boolean;
}>;
export declare function enforceMessageAutomod(opts: {
    user_id: string;
    text: string;
    edit: boolean;
    guild_id?: string | null;
    channel_id: string;
    message_id?: string;
}): Promise<void>;
export declare function enforceNameAutomod(opts: {
    user_id: string;
    name: string | null | undefined;
    field: string;
    source: "thread_name" | "channel_name" | "guild_name";
    guild_id?: string | null;
    channel_id?: string | null;
}): Promise<void>;
export declare function automodVerifiedReport(opts: {
    report_id: string;
    user_id: string;
    content: string;
    guild_id?: string | null;
    channel_id?: string | null;
    message_id?: string | null;
}): Promise<{
    action: AutomodActionTaken;
    entry: AutomodAction | null;
    blocked: boolean;
} | null>;
export declare function reverseAutomodAction(entry: AutomodAction, staff_id: string, reversal: "undo" | "not_a_match" | "false_positive"): Promise<void>;
export declare function assertLoginNotLocked(user_id: string, ip?: string | null): Promise<void>;
export declare function recordFailedLogin(user_id: string, ip?: string | null): Promise<void>;
export declare const clearFailedLogins: (user_id: string, ip?: string | null) => Promise<import("typeorm").DeleteResult | undefined>;
export declare function assertRegistrationAllowedForIp(ip: string, username?: string): Promise<void>;
export declare function recordRegistrationForIp(ip: string): Promise<void>;
//# sourceMappingURL=instanceAutomod.d.ts.map