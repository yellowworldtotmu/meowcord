import { Snowflake } from "../../Identifiers";
import { PartialUser } from "../users";
import { GuildNsfwLevel, GuildPremiumTier, GuildVerificationLevel } from "./GuildSchema";
import { GuildProfileResponse, PublicChannel, RoleColors } from "@spacebar/schemas";
export type InviteListResponse = PublicInvite[];
export interface PublicInvite {
    code: string;
    type: InviteType;
    channel: PublicChannel | null;
    guild_id?: Snowflake;
    guild?: InviteGuild;
    profile?: GuildProfileResponse;
    inviter?: PartialUser;
    flags?: InviteFlags;
    target_type?: number;
    target_user?: PartialUser;
    roles?: InviteRole[];
    approximate_member_count?: number;
    approximate_presence_count?: number;
    expires_at: string | null;
    new_member?: boolean;
    show_verification_form?: boolean;
    is_nickname_changeable?: boolean;
    target_users_job_status?: InviteTargetUsersJob;
}
export declare enum InviteType {
    GUILD = 0,
    GROUP_DM = 1,
    FRIEND = 2
}
export declare enum InviteFlags {
    IS_GUEST_INVITE = 1,// temporary voice channel access
    IS_VIEWED = 2,// TODO
    IS_ENHANCED = 4,// Unknown
    IS_APPLICATION_BYPASS = 8
}
export interface InviteTargetUsersJob {
    status: InviteTargetUsersJobStatus;
    total_users: number;
    processed_users: number;
    created_at: Date | null;
    completed_at: Date | null;
    error_message: string | null;
}
export declare enum InviteTargetUsersJobStatus {
    UNSPECIFIED = 0,
    PROCESSING = 1,
    COMPLETED = 2,
    FAILED = 3
}
export interface InviteGuild {
    id: Snowflake;
    name: string;
    icon: string | null;
    description: string | null;
    banner: string | null;
    splash: string | null;
    verification_level: GuildVerificationLevel;
    features: string[];
    vanity_url_code: string | null;
    premium_subscription_count?: number;
    premium_tier: GuildPremiumTier;
    nsfw: boolean;
    nsfw_level: GuildNsfwLevel;
}
export interface InviteRole {
    id: Snowflake;
    name: string;
    position: number;
    color: number;
    colors: RoleColors;
    icon?: string | null;
    unicode_emoji?: string | null;
}
//# sourceMappingURL=Invite.d.ts.map