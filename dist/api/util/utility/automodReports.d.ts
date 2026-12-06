export declare const FEDERATED_AUTOMOD_REPORT = "federated_automod";
export interface AutomodReportPayload {
    user_id: string;
    rule: string;
    action: string;
    excerpt?: string;
    detail?: string;
    guild_name?: string | null;
    created_at?: string;
}
export declare function reportToHomeInstance(user: {
    id: string;
    federated_instance?: string | null;
}, entry: {
    rule: string;
    action: string;
    excerpt?: string;
    detail?: string;
    guild_name?: string | null;
}): Promise<boolean>;
export declare function receiveAutomodReport(sender: string, own: string, body: Record<string, unknown>): Promise<{
    id: string;
    duplicate: boolean;
}>;
//# sourceMappingURL=automodReports.d.ts.map