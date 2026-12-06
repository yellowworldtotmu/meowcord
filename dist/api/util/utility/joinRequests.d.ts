import { Guild, GuildJoinRequest, GuildJoinRequestStatus } from "@spacebar/database";
import { GuildMemberVerificationFormField } from "@spacebar/schemas";
import { ApiError, DmChannelDTO } from "@spacebar/util";
export declare const JOIN_REQUEST_INTERVIEW_CHANNEL_FLAG: number;
export declare const APPLICATION_BYPASS_INVITE_FLAG: number;
export declare const UNKNOWN_JOIN_REQUEST: ApiError;
export declare const isApplyGuild: (features: string[]) => boolean;
export declare const needsManualApproval: (fields: GuildMemberVerificationFormField[] | undefined) => boolean;
export declare const findJoinRequest: (where: {
    id?: string;
    guild_id?: string;
    user_id?: string;
}) => Promise<GuildJoinRequest | null>;
type JoinRequestEvent = "GUILD_JOIN_REQUEST_CREATE" | "GUILD_JOIN_REQUEST_UPDATE";
export declare function emitJoinRequest(event: JoinRequestEvent, request: GuildJoinRequest, moderatorEvent?: JoinRequestEvent): Promise<void>;
export declare function deleteJoinRequest(request: GuildJoinRequest): Promise<void>;
export declare function startJoinRequest(guild_id: string, user_id: string, reset?: boolean): Promise<GuildJoinRequest>;
export declare function validateFormResponses(fields: GuildMemberVerificationFormField[], submitted: unknown): {
    field_type: string;
    label: string;
    description?: string | null;
    automations?: import("@spacebar/schemas").GuildMemberVerificationAutomations | null;
    required: boolean;
    values?: import("@spacebar/schemas").GuildMemberVerificationRules | null;
    choices?: import("@spacebar/schemas").GuildMemberVerificationChoices | null;
    placeholder?: string | null;
    response: {} | null;
}[];
export declare function submitJoinRequest(guild: Guild, user_id: string, form_fields: unknown): Promise<GuildJoinRequest>;
export declare function actionJoinRequest(request: GuildJoinRequest, moderator_id: string, action: Extract<GuildJoinRequestStatus, "APPROVED" | "REJECTED">, rejection_reason?: string | null): Promise<GuildJoinRequest>;
export declare function bulkActionJoinRequests(guild_id: string, moderator_id: string, action: "APPROVED" | "REJECTED"): Promise<number>;
export declare function joinRequestGuildsForUser(user_id: string): Promise<{
    id: string;
    name: string;
    icon: string | null;
    splash: string | null;
    discovery_splash: string | null;
    banner: string | null;
    description: string | null;
    features: string[];
    approximate_member_count: number;
}[]>;
export declare function openInterview(request: GuildJoinRequest, moderator_id: string): Promise<DmChannelDTO>;
export declare function ackJoinRequest(guild_id: string, user_id: string): Promise<GuildJoinRequest>;
export declare function requireJoinRequestModerator(guild_id: string, user_id: string): Promise<void>;
export {};
//# sourceMappingURL=joinRequests.d.ts.map