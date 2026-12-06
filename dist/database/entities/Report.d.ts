import { BaseClass } from "./BaseClass";
export type ReportStatus = "open" | "resolved" | "dismissed";
export interface ReportSnapshot {
    author?: {
        id: string;
        username: string;
        discriminator?: string;
        global_name?: string | null;
        avatar?: string | null;
    };
    author_id?: string;
    content?: string;
    attachments?: {
        id?: string;
        filename: string;
        url: string;
        content_type?: string | null;
    }[];
    embeds?: number;
    sent_at?: string;
    name?: string;
    encrypted?: {
        verified: boolean;
        reason?: string;
        files?: string[];
    };
    guild_name?: string;
    context?: ReportContextMessage[];
}
export interface ReportContextMessage {
    id: string;
    type?: number;
    author?: ReportSnapshot["author"];
    content: string;
    sent_at?: string;
    files: number;
    embeds: number;
    encrypted?: {
        verified: boolean;
    };
    after: boolean;
}
export declare class Report extends BaseClass {
    type: string;
    status: ReportStatus;
    reporter_id?: string | null;
    reported_user_id?: string | null;
    guild_id?: string | null;
    channel_id?: string | null;
    message_id?: string | null;
    application_id?: string | null;
    stage_instance_id?: string | null;
    guild_scheduled_event_id?: string | null;
    widget_id?: string | null;
    reason: string;
    breadcrumbs: number[];
    elements: Record<string, string[] | string>;
    snapshot?: ReportSnapshot | null;
    created_at: Date;
    resolved_by?: string | null;
    resolved_at?: Date | null;
    resolution_note?: string | null;
    violation_id?: string | null;
}
//# sourceMappingURL=Report.d.ts.map