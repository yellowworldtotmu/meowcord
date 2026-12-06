import { Application, EmbeddedActivity } from "@spacebar/database";
export declare function ensureInteractionKeys(applicationId: string): Promise<string>;
export declare function postSignedInteraction(url: string, privateKeyPem: string, payload: unknown, signatureOverride?: string, applicationId?: string, { signal, timeoutMs }?: {
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<Response>;
export declare function verifyInteractionsEndpoint(applicationId: string, url: string): Promise<boolean>;
export declare const isDiscoverable: (app: Application) => boolean;
export declare function toPublicApplication(app: Application): {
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
    bot?: import("../../../schemas").PublicUser | undefined;
};
export declare function activityConfig(activity: EmbeddedActivity): {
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
export declare function findPublicApplications(ids: string[]): Promise<{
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
    bot?: import("../../../schemas").PublicUser | undefined;
    embedded_activity_config?: {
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
    } | undefined;
    embedded_surfaces?: number[] | undefined;
}[]>;
export declare const isDirectoryApplication: (app: Application) => Promise<boolean>;
export declare function toDirectoryApplication(app: Application): Promise<{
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
    bot?: import("../../../schemas").PublicUser | undefined;
    embedded_activity_config?: {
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
    } | undefined;
    categories: never[];
    directory_entry: {
        guild_count: number;
        detailed_description: string;
        short_description: string;
        supported_locales: string[];
        carousel_items: never[];
        popular_application_command_ids: string[];
        popular_application_commands: ({
            id: string;
            application_id: string;
            version: string;
            default_member_permissions: string | null;
            type: import("../../../schemas").ApplicationCommandType;
            name: string;
            name_localizations: Record<string, string> | null;
            description: string;
            description_localizations: Record<string, string> | null;
            guild_id: string;
            options?: import("../../../schemas").ApplicationCommandOption[] | undefined;
            contexts: import("../../../schemas").InteractionContextType[] | null;
            integration_types: 0[] | import("../../../schemas").ApplicationIntegrationType[];
            nsfw: boolean;
            handler?: import("../../../schemas").ApplicationCommandHandlerType | undefined;
        } | {
            id: string;
            application_id: string;
            version: string;
            default_member_permissions: string | null;
            type: import("../../../schemas").ApplicationCommandType;
            name: string;
            name_localizations: Record<string, string> | null;
            description: string;
            description_localizations: Record<string, string> | null;
            dm_permission: boolean;
            options?: import("../../../schemas").ApplicationCommandOption[] | undefined;
            contexts: import("../../../schemas").InteractionContextType[] | null;
            integration_types: 0[] | import("../../../schemas").ApplicationIntegrationType[];
            nsfw: boolean;
            handler?: import("../../../schemas").ApplicationCommandHandlerType | undefined;
        })[];
        external_urls: never[];
        type: number;
    };
    external_assets: never[];
}>;
export declare function profileApplication(botId: string): Promise<{
    id: string;
    flags: number;
    verified: boolean;
    popular_application_command_ids: never[];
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
    storefront_available: boolean;
} | undefined>;
export declare function toOwnedApplication(app: Application): {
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
    bot?: import("../../../schemas").PublicUser | undefined;
    owner_id: string;
    owner: import("../../../schemas").PublicUser;
    redirect_uris: string[];
    interactions_endpoint_url: string | null;
    rpc_application_state: number;
    store_application_state: number;
    verification_state: number;
    integration_public: boolean;
    integration_require_code_grant: boolean;
    discoverability_state: number;
    discovery_eligibility_flags: number;
    team: import("@spacebar/database").Team | null;
};
export declare function listDirectoryApplications(query: string, skip: number, take: number): Promise<{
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
        bot?: import("../../../schemas").PublicUser | undefined;
        embedded_activity_config?: {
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
        } | undefined;
        categories: never[];
        directory_entry: {
            guild_count: number;
            detailed_description: string;
            short_description: string;
            supported_locales: string[];
            carousel_items: never[];
            popular_application_command_ids: string[];
            popular_application_commands: ({
                id: string;
                application_id: string;
                version: string;
                default_member_permissions: string | null;
                type: import("../../../schemas").ApplicationCommandType;
                name: string;
                name_localizations: Record<string, string> | null;
                description: string;
                description_localizations: Record<string, string> | null;
                guild_id: string;
                options?: import("../../../schemas").ApplicationCommandOption[] | undefined;
                contexts: import("../../../schemas").InteractionContextType[] | null;
                integration_types: 0[] | import("../../../schemas").ApplicationIntegrationType[];
                nsfw: boolean;
                handler?: import("../../../schemas").ApplicationCommandHandlerType | undefined;
            } | {
                id: string;
                application_id: string;
                version: string;
                default_member_permissions: string | null;
                type: import("../../../schemas").ApplicationCommandType;
                name: string;
                name_localizations: Record<string, string> | null;
                description: string;
                description_localizations: Record<string, string> | null;
                dm_permission: boolean;
                options?: import("../../../schemas").ApplicationCommandOption[] | undefined;
                contexts: import("../../../schemas").InteractionContextType[] | null;
                integration_types: 0[] | import("../../../schemas").ApplicationIntegrationType[];
                nsfw: boolean;
                handler?: import("../../../schemas").ApplicationCommandHandlerType | undefined;
            })[];
            external_urls: never[];
            type: number;
        };
        external_assets: never[];
    }[];
    total: number;
}>;
//# sourceMappingURL=Application.d.ts.map