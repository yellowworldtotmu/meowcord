import { ActivityInstance, Application, EmbeddedActivity } from "@spacebar/database";
import { BuiltinActivity } from "./common";
export * from "./common";
export declare const APPLICATION_EMBEDDED: number;
export declare const APPLICATION_EMBEDDED_RELEASED: number;
export declare const BUILTIN_ACTIVITIES: Record<string, BuiltinActivity>;
export declare function activityApplication(activity: EmbeddedActivity): {
    id: string;
    name: string;
    icon: string | null;
    description: string;
    summary: string;
    type: null;
    cover_image: string | undefined;
    flags: number;
    hook: boolean;
    bot_public: boolean;
    bot_require_code_grant: boolean;
    verify_key: string;
    tags: string[];
    guild_id: string | undefined;
    terms_of_service_url: string | undefined;
    privacy_policy_url: string | undefined;
    custom_install_url: string | undefined;
    install_params: {
        scopes: string[];
        permissions: string;
    } | null | undefined;
    integration_types_config: Partial<Record<"0" | "1", {
        oauth2_install_params?: {
            scopes: string[];
            permissions: string;
        } | null;
    }>>;
    is_monetized: boolean;
    is_verified: boolean;
    is_discoverable: boolean;
    storefront_available: boolean;
    bot?: import("@spacebar/schemas").PublicUser | undefined;
    embedded_activity_config: {
        application_id: string;
        activity_preview_video_asset_id: null;
        supported_platforms: string[];
        default_orientation_lock_state: number;
        tablet_default_orientation_lock_state: number;
        requires_age_gate: boolean;
        legacy_responsive_aspect_ratio: boolean;
        premium_tier_requirement: null;
        free_period_starts_at: null;
        free_period_ends_at: null;
        client_platform_config: {
            web: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
            android: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
            ios: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
        };
        shelf_rank: number;
        has_csp_exception: boolean;
        displays_advertisements: boolean;
        blocked_locales: never[];
        supported_locales: never[];
    };
    embedded_surfaces: number[];
};
export declare function testerApplicationIds(userId: string): Promise<string[]>;
export declare function canTestApplication(userId: string, application: Application): Promise<boolean>;
export declare function activityShelf(userId?: string): Promise<{
    activities: {
        application_id: string;
        activity_preview_video_asset_id: null;
        supported_platforms: string[];
        default_orientation_lock_state: number;
        tablet_default_orientation_lock_state: number;
        requires_age_gate: boolean;
        legacy_responsive_aspect_ratio: boolean;
        premium_tier_requirement: null;
        free_period_starts_at: null;
        free_period_ends_at: null;
        client_platform_config: {
            web: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
            android: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
            ios: {
                label_type: number;
                label_from: null;
                label_until: null;
                release_phase: string;
                omit_badge_from_surfaces: never[];
            };
        };
        shelf_rank: number;
        has_csp_exception: boolean;
        displays_advertisements: boolean;
        blocked_locales: never[];
        supported_locales: never[];
    }[];
    applications: {
        id: string;
        name: string;
        icon: string | null;
        description: string;
        summary: string;
        type: null;
        cover_image: string | undefined;
        flags: number;
        hook: boolean;
        bot_public: boolean;
        bot_require_code_grant: boolean;
        verify_key: string;
        tags: string[];
        guild_id: string | undefined;
        terms_of_service_url: string | undefined;
        privacy_policy_url: string | undefined;
        custom_install_url: string | undefined;
        install_params: {
            scopes: string[];
            permissions: string;
        } | null | undefined;
        integration_types_config: Partial<Record<"0" | "1", {
            oauth2_install_params?: {
                scopes: string[];
                permissions: string;
            } | null;
        }>>;
        is_monetized: boolean;
        is_verified: boolean;
        is_discoverable: boolean;
        storefront_available: boolean;
        bot?: import("@spacebar/schemas").PublicUser | undefined;
        embedded_activity_config: {
            application_id: string;
            activity_preview_video_asset_id: null;
            supported_platforms: string[];
            default_orientation_lock_state: number;
            tablet_default_orientation_lock_state: number;
            requires_age_gate: boolean;
            legacy_responsive_aspect_ratio: boolean;
            premium_tier_requirement: null;
            free_period_starts_at: null;
            free_period_ends_at: null;
            client_platform_config: {
                web: {
                    label_type: number;
                    label_from: null;
                    label_until: null;
                    release_phase: string;
                    omit_badge_from_surfaces: never[];
                };
                android: {
                    label_type: number;
                    label_from: null;
                    label_until: null;
                    release_phase: string;
                    omit_badge_from_surfaces: never[];
                };
                ios: {
                    label_type: number;
                    label_from: null;
                    label_until: null;
                    release_phase: string;
                    omit_badge_from_surfaces: never[];
                };
            };
            shelf_rank: number;
            has_csp_exception: boolean;
            displays_advertisements: boolean;
            blocked_locales: never[];
            supported_locales: never[];
        };
        embedded_surfaces: number[];
    }[];
    assets: {
        [k: string]: import("@spacebar/database").ActivityAsset[];
    };
}>;
export declare function ownedEmbeddedActivity(applicationId: string, userId: string): Promise<EmbeddedActivity>;
export declare function enableApplicationActivity(application: Application): Promise<void>;
export declare function launchActivity(opts: {
    userId: string;
    applicationId: string;
    channelId: string;
    sessionId?: string;
    nonce?: string;
}): Promise<{
    instance: ActivityInstance;
    data: import("@spacebar/util").EmbeddedActivityInstance;
}>;
export declare function initEmbeddedActivities({ retryUploads }?: {
    retryUploads?: boolean | undefined;
}): Promise<void>;
//# sourceMappingURL=index.d.ts.map