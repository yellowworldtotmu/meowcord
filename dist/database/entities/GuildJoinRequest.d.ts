import { BaseClass } from "./BaseClass";
import { Guild } from "./Guild";
import { User } from "./User";
export type GuildJoinRequestStatus = "STARTED" | "SUBMITTED" | "REJECTED" | "APPROVED";
export declare class GuildJoinRequest extends BaseClass {
    guild_id: string;
    guild?: Guild;
    user_id: string;
    user?: User;
    application_status: GuildJoinRequestStatus;
    form_responses: Record<string, unknown>[];
    created_at: Date;
    actioned_at?: Date | null;
    actioned_by_id?: string | null;
    actioned_by?: User | null;
    rejection_reason?: string | null;
    last_seen?: Date | null;
    interview_channel_id?: string | null;
    static activeForUser(user_id: string): Promise<GuildJoinRequest[]>;
    toJSON(scope?: "self" | "moderator"): {
        id: string;
        join_request_id: string;
        created_at: string;
        application_status: GuildJoinRequestStatus;
        guild_id: string;
        user_id: string;
        last_seen: string | null;
        rejection_reason: string | null;
        interview_channel_id: string | null;
        actioned_at: string | null;
        form_responses: Record<string, unknown>[];
        reviewed_at?: string | null | undefined;
        actioned_by_user?: import("../../schemas").PublicUser | null | undefined;
        user?: import("../../schemas").PublicUser | undefined;
    };
}
//# sourceMappingURL=GuildJoinRequest.d.ts.map