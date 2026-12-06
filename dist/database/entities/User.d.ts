import { Request } from "express";
import { FindOptionsWhere } from "typeorm";
import { BaseClass } from "./BaseClass";
import { AvatarDecoration } from "./AvatarDecoration";
import { Channel } from "./Channel";
import { ConnectedAccount } from "./ConnectedAccount";
import { Relationship } from "./Relationship";
import { SecurityKey } from "./SecurityKey";
import { Session } from "./Session";
import { UserSettings } from "./UserSettings";
import { AvatarDecorationData, Collectibles, DisplayNameStyle, PartialUser, PrimaryGuild, ProfileCollectible, RecentAvatar, PublicUser, UserGuildSettings, UserPrivate } from "@spacebar/schemas";
export type JoinStatus = "pending" | "approved" | "rejected";
export interface AccountPreferences {
    consents?: Record<string, boolean>;
    email_categories?: Record<string, boolean>;
    email_settings_initialized?: boolean;
    notification_flags?: number;
    badge_settings?: {
        display_order?: string[];
        hidden_badges?: string[];
    };
    harvest?: HarvestRecord;
}
export interface ProfileWidget {
    id: string;
    data: {
        type: string;
        [key: string]: string | number | boolean | null | object;
    };
}
export interface HarvestRecord {
    harvest_id: string;
    user_id: string;
    email: string;
    state: string;
    status: number;
    created_at: string;
    completed_at: string | null;
    polled_at: string | null;
    updated_at: string;
    backends: Record<string, string>;
    shadow_run: boolean;
    harvest_metadata: {
        user_is_staff: boolean;
        sla_email_sent: boolean;
        bypass_cooldown: boolean;
        is_provisional: boolean;
    };
}
export declare class User extends BaseClass {
    username: string;
    discriminator: string;
    global_name?: string | null;
    avatar?: string;
    accent_color?: number;
    banner?: string;
    theme_colors?: number[];
    pronouns?: string;
    phone?: string | null;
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
    totp_secret?: string;
    totp_last_ticket?: string;
    created_at: Date;
    premium_since: Date;
    verified: boolean;
    disabled: boolean;
    deleted: boolean;
    hide_premium_badge: boolean;
    account_standing?: number | null;
    suspended_until?: Date | null;
    join_reason?: string | null;
    join_status?: JoinStatus | null;
    email?: string;
    flags: number;
    public_flags: number;
    purchased_flags: number;
    premium_usage_flags: number;
    rights: string;
    sessions: Session[];
    relationships: Relationship[];
    connected_accounts: ConnectedAccount[];
    data: {
        valid_tokens_since: Date;
        hash?: string;
    };
    fingerprints: string[];
    registration_ip?: string | null;
    settings?: UserSettings;
    security_keys: SecurityKey[];
    badge_ids?: string[];
    avatar_decoration_data?: AvatarDecorationData;
    display_name_styles?: DisplayNameStyle;
    collectibles?: Collectibles;
    primary_guild?: PrimaryGuild;
    profile_collectibles?: ProfileCollectible[] | null;
    recent_avatars?: RecentAvatar[] | null;
    account_preferences?: AccountPreferences | null;
    private_channel_settings?: UserGuildSettings | null;
    pride_badges?: string[];
    profile_widgets?: ProfileWidget[] | null;
    avatar_corner_radius?: number | null;
    avatar_decoration?: AvatarDecoration;
    avatar_decoration_id?: string;
    federated_instance?: string | null;
    remote_badges?: {
        id: string;
        kind: string;
        description: string;
        pride_flag?: string;
        icon?: string;
    }[] | null;
    applyPremiumDefaults(): void;
    validate(): void;
    toPublicUser(): PublicUser;
    toPartialUser(): PartialUser;
    toPrivateUser(extraFields?: (keyof User)[]): UserPrivate;
    static setAccountPreferences(id: string, values: Partial<AccountPreferences>): Promise<void>;
    static setHarvest(id: string, harvest: HarvestRecord, replacing: {
        harvest_id: string;
    } | {
        pending_since: string;
        previous_id: string | null;
    }): Promise<boolean>;
    static getPublicUser(user_id: string): Promise<PublicUser>;
    static generateDiscriminator(username: string): Promise<string | undefined>;
    static isValidPomeloUsername(username: string): boolean;
    static loginWhere(login: string): FindOptionsWhere<User>[];
    static isUsernameBlacklisted(username: string): boolean;
    /** Throws the error the client shows under the username field when the instance has blacklisted the name. */
    static assertUsernameAllowed(username: string): void;
    static isUsernameTaken(username: string, exceptUserId?: string): Promise<boolean>;
    static suggestUsername(source: string, exceptUserId?: string): Promise<string>;
    get tag(): string;
    static register({ email, username, password, id, req, bot, global_name, pride_badges, registration_ip, }: {
        registration_ip?: string | null;
        username: string;
        global_name?: string;
        pride_badges?: string[];
        password?: string;
        email?: string;
        date_of_birth?: Date;
        id?: string;
        req?: Request;
        bot?: boolean;
    }): Promise<User>;
    getDmChannelWith(user_id: string): Promise<Channel>;
    getDmChannels(): Promise<Channel[]>;
}
//# sourceMappingURL=User.d.ts.map