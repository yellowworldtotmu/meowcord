import { base64str, ConnectedAccountSchema, ProfileCollectibleSkuList, ProfileThemeColorList, Snowflake, UserSettingsSchema } from "@spacebar/schemas";
import { BitField } from "@spacebar/util/util";
import { Relationship, Session } from "@spacebar/database/entities";
interface UserEntityPleaseRewriteThankYou {
    id: Snowflake;
    username: string;
    discriminator: string;
    global_name?: string | null;
    avatar?: string;
    accent_color?: number;
    banner?: string;
    theme_colors?: number[];
    pronouns?: string;
    phone?: string;
    desktop: boolean;
    mobile: boolean;
    premium: boolean;
    premium_type: number;
    bot: boolean;
    bio: string;
    system: boolean;
    nsfw_allowed: boolean;
    mfa_enabled: boolean;
    webauthn_enabled: boolean;
    created_at: Date;
    premium_since: Date;
    verified: boolean;
    disabled: boolean;
    deleted: boolean;
    email?: string;
    flags: number;
    public_flags: number;
    purchased_flags: number;
    premium_usage_flags: number;
    rights: string;
    sessions: Session[];
    relationships: Relationship[];
    connected_accounts: ConnectedAccountSchema[];
    fingerprints: string[];
    settings?: UserSettingsSchema;
    badge_ids?: string[];
    avatar_decoration_data?: AvatarDecorationData;
    display_name_styles?: DisplayNameStyle;
    collectibles?: Collectibles;
    primary_guild?: PrimaryGuild;
    profile_collectibles?: ProfileCollectible[] | null;
    avatar_corner_radius?: number | null;
}
export interface PartialUser {
    id: Snowflake;
    username: string;
    discriminator: string;
    global_name?: string | null;
    avatar: string | null;
    avatar_decoration_data?: AvatarDecorationData | null;
    collectibles?: Collectibles | null;
    display_name_styles?: DisplayNameStyle | null;
    primary_guild?: PrimaryGuild | null;
    bot?: boolean;
    system?: boolean;
    banner?: string | null;
    accent_color?: number | null;
    public_flags?: number;
    avatar_corner_radius?: number | null;
}
export interface AvatarDecorationData {
    asset: string;
    sku_id: Snowflake;
    expires_at: string | null;
}
export interface RecentAvatar {
    id: Snowflake;
    storage_hash: string;
    description: string | null;
}
export interface ProfileCollectible {
    sku_id: Snowflake;
    type: number;
    expires_at: string | null;
}
export interface Collectibles {
    nameplate: NameplateData | null;
}
export interface NameplateData {
    asset: string;
    sku_id: Snowflake;
    label: string;
    palette: string;
    expires_at: number | null;
}
export interface DisplayNameStyle {
    font_id: number;
    effect_id: number;
    colors: number[];
}
export interface PrimaryGuild {
    identity_enabled: boolean | null;
    identity_guild_id: Snowflake | null;
    tag: string | null;
    badge: string | null;
}
export declare enum PublicUserEnum {
    username = 0,
    discriminator = 1,
    global_name = 2,
    id = 3,
    public_flags = 4,
    avatar = 5,
    accent_color = 6,
    banner = 7,
    bio = 8,
    bot = 9,
    system = 10,
    premium_since = 11,
    premium_type = 12,
    theme_colors = 13,
    pronouns = 14,
    badge_ids = 15,
    avatar_decoration_data = 16,
    display_name_styles = 17,
    collectibles = 18,
    primary_guild = 19,
    avatar_corner_radius = 20
}
export type PublicUserKeys = keyof typeof PublicUserEnum;
export declare enum PrivateUserEnum {
    flags = 0,
    mfa_enabled = 1,
    email = 2,
    phone = 3,
    verified = 4,
    nsfw_allowed = 5,
    premium = 6,
    premium_type = 7,
    purchased_flags = 8,
    premium_usage_flags = 9,
    disabled = 10,
    settings = 11
}
export type PrivateUserKeys = keyof typeof PrivateUserEnum | PublicUserKeys;
export declare const PublicUserProjection: PublicUserKeys[];
export declare const PrivateUserProjection: PrivateUserKeys[];
export type PublicUser = Pick<UserEntityPleaseRewriteThankYou, PublicUserKeys>;
export type PrivateUser = Pick<UserEntityPleaseRewriteThankYou, PrivateUserKeys>;
export interface UserPrivate extends Pick<UserEntityPleaseRewriteThankYou, PrivateUserKeys> {
    locale: string;
}
export declare class UserFlags extends BitField {
    static FLAGS: {
        DISCORD_EMPLOYEE: bigint;
        PARTNERED_SERVER_OWNER: bigint;
        HYPESQUAD_EVENTS: bigint;
        BUGHUNTER_LEVEL_1: bigint;
        MFA_SMS: bigint;
        PREMIUM_PROMO_DISMISSED: bigint;
        HOUSE_BRAVERY: bigint;
        HOUSE_BRILLIANCE: bigint;
        HOUSE_BALANCE: bigint;
        EARLY_SUPPORTER: bigint;
        TEAM_USER: bigint;
        TRUST_AND_SAFETY: bigint;
        SYSTEM: bigint;
        HAS_UNREAD_URGENT_MESSAGES: bigint;
        BUGHUNTER_LEVEL_2: bigint;
        UNDERAGE_DELETED: bigint;
        VERIFIED_BOT: bigint;
        EARLY_VERIFIED_BOT_DEVELOPER: bigint;
        CERTIFIED_MODERATOR: bigint;
        BOT_HTTP_INTERACTIONS: bigint;
        SPAMMER: bigint;
        DISABLE_PREMIUM: bigint;
        ACTIVE_DEVELOPER: bigint;
        PROVISIONAL_ACCOUNT: bigint;
        OFFICIAL_TAG: bigint;
        SYSTEM_TAG: bigint;
        AI_ACCOUNT: bigint;
        HIGH_GLOBAL_RATE_LIMIT: bigint;
        DELETED: bigint;
        DISABLED_SUSPICIOUS_ACCOUNT: bigint;
        SELF_DELETED: bigint;
        PREMIUM_DISCIRMINATOR: bigint;
        USED_DESKTOP_CLIENT: bigint;
        USED_WEB_CLIENT: bigint;
        USED_MOBILE_CLIENT: bigint;
        DISABLED: bigint;
        HAS_SESSION_STARTED: bigint;
        QUARANTINED: bigint;
        PREMIUM_ELEGIBLE_FOR_UNIQUE_USERNAME: bigint;
        COLLABORATOR: bigint;
        RESTRICTED_COLLABORATOR: bigint;
    };
}
export declare class UserAccountModifySchema {
    /**
     * @maxLength 32
     */
    global_name?: string | null;
}
export declare class UserProfileModifySchema {
    /**
     * @maxLength 40
     */
    pronouns?: string | null;
    /**
     * @maxLength 190
     */
    bio?: string | null;
    banner?: base64str | null;
    accent_color?: number | null;
    theme_colors?: ProfileThemeColorList | null;
    /**
     * @maxLength 64
     */
    popout_animation_particle_type?: Snowflake | null;
    /**
     * @maxLength 64
     */
    emoji_id?: Snowflake | null;
    /**
     * @maxLength 64
     */
    profile_effect_id?: Snowflake | null;
    collectibles_sku_ids?: ProfileCollectibleSkuList | null;
}
export {};
//# sourceMappingURL=User.d.ts.map