import { BaseClass } from "./BaseClass";
import { Team } from "./Team";
import { User } from "./User";
import { Guild } from "./Guild";
import { Emoji } from "./Emoji";
export interface ApplicationAsset {
    id: string;
    name: string;
    type: number;
}
export interface ApplicationWidgetField {
    value_type: "data" | "custom_string" | "application_asset";
    presentation_type: "text" | "number" | "image" | "duration";
    value: string;
    fallback?: Omit<ApplicationWidgetField, "fallback"> | null;
}
export interface ApplicationWidgetSurface {
    layout: string;
    components: Record<string, {
        fields: Record<string, ApplicationWidgetField>;
    }>;
}
export interface ApplicationWidgetAsset {
    key: string;
    asset_id: string;
    width: number;
    height: number;
    is_animated: boolean;
    updated_at: string;
}
export interface ApplicationWidgetConfig {
    config_id: string;
    surfaces: Partial<Record<string, ApplicationWidgetSurface>>;
    assets: ApplicationWidgetAsset[];
    updated_at: string;
}
export declare class Application extends BaseClass {
    name: string;
    icon?: string;
    description: string;
    summary: string;
    type?: object;
    hook: boolean;
    bot_public?: boolean;
    bot_require_code_grant?: boolean;
    verify_key: string;
    interactions_private_key?: string;
    client_secret_hash?: string | null;
    owner: User;
    owner_id: string;
    flags: number;
    redirect_uris: string[];
    rpc_application_state: number;
    store_application_state: number;
    verification_state: number;
    interactions_endpoint_url?: string;
    integration_public: boolean;
    integration_require_code_grant: boolean;
    discoverability_state: number;
    discovery_eligibility_flags: number;
    bot?: User;
    tags?: string[];
    cover_image?: string;
    install_params?: {
        scopes: string[];
        permissions: string;
    };
    integration_types_config?: Partial<Record<"0" | "1", {
        oauth2_install_params?: {
            scopes: string[];
            permissions: string;
        } | null;
    }>> | null;
    terms_of_service_url?: string;
    privacy_policy_url?: string;
    guild_id?: string;
    guild?: Guild;
    custom_install_url?: string;
    assets: ApplicationAsset[];
    widget_config?: ApplicationWidgetConfig | null;
    widget_public: boolean;
    team?: Team;
    emojis: Emoji[];
}
//# sourceMappingURL=Application.d.ts.map