import { Report } from "@spacebar/database";
import { ChannelType, CreateReportSchema } from "@spacebar/schemas";
type MenuNode = {
    key?: string;
    header?: string;
    children?: [string, number][];
};
type Menu = {
    root_node_id: number;
    nodes: Record<string, MenuNode>;
};
export declare const reportReason: (report: Pick<Report, "type" | "reason" | "breadcrumbs">) => string;
export declare const REPORT_CONTEXT_BEFORE = 15;
export declare const REPORT_CONTEXT_AFTER = 10;
export declare function createReport(type: string, body: CreateReportSchema, reporterId: string, menu: Menu): Promise<Report>;
export declare function describeReports(reports: Report[], viewer?: {
    ip?: string;
    userAgent?: string;
}): Promise<{
    id: string;
    type: string;
    status: import("@spacebar/database").ReportStatus;
    reason: string;
    elements: Record<string, string | string[]>;
    created_at: Date;
    reporter: {
        id: string;
        username: string;
        discriminator: string;
        global_name: string | null;
        avatar: string | null;
        disabled: boolean;
    } | {
        id: string;
    } | null;
    reported_user: {
        id: string;
        username: string;
        discriminator: string;
        global_name: string | null;
        avatar: string | null;
        disabled: boolean;
    } | {
        id: string;
    } | null;
    guild: {
        id: string;
        name: string;
        icon: string | null;
    } | {
        name?: undefined;
        icon?: undefined;
        id: string;
    } | null;
    channel: {
        id: string;
        name: string | null;
        type: ChannelType;
        recipients?: {
            id: string;
            username: string;
            global_name: string | null;
        }[] | undefined;
    } | {
        id: string;
    } | null;
    message_id: string | null;
    message_exists: boolean;
    application_id: string | null;
    guild_scheduled_event_id: string | null;
    stage_instance_id: string | null;
    snapshot: {
        author?: {
            id: string;
            username: string;
            discriminator?: string;
            global_name?: string | null;
            avatar?: string | null;
        };
        author_id?: string;
        content?: string;
        embeds?: number;
        sent_at?: string;
        name?: string;
        encrypted?: {
            verified: boolean;
            reason?: string;
            files?: string[];
        };
        guild_name?: string;
        context?: import("@spacebar/database").ReportContextMessage[];
        attachments: {
            id?: string;
            filename: string;
            content_type?: string | null;
            url: string;
        }[] | undefined;
    } | null;
    resolved_by: {
        id: string;
        username: string;
        discriminator: string;
        global_name: string | null;
        avatar: string | null;
        disabled: boolean;
    } | {
        id: string;
    } | null;
    resolved_at: Date | null;
    resolution_note: string | null;
    violation_id: string | null;
    related: {
        scope: string;
        open: number;
        reporters: number;
    };
    reported_user_history: {
        created_at: Date | null;
        reports: {
            open: number;
            resolved: number;
            dismissed: number;
        };
        violations: {
            total: number;
            active: number;
        };
    } | null;
    reporter_record: {
        open: number;
        resolved: number;
        dismissed: number;
    } | null;
}[]>;
export {};
//# sourceMappingURL=reports.d.ts.map