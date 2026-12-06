import { FindOptionsWhere } from "typeorm";
import { Application, ApplicationWidgetConfig, ApplicationWidgetSurface } from "@spacebar/database";
export declare const MAX_WIDGET_ASSETS = 20;
export declare const MAX_WIDGET_TEXT = 256;
export declare const MAX_IDENTITY_KEYS = 50;
export declare const DATA_KEY: RegExp;
type FieldKind = "text" | "media" | "number";
type Components = Record<string, Record<string, FieldKind>>;
export declare const WIDGET_LAYOUTS: Record<string, Record<string, Components>>;
export declare function parseWidgetSurfaces(raw: unknown, assetKeys: Set<string>): Record<string, ApplicationWidgetSurface>;
export declare const isWidgetComplete: (config?: ApplicationWidgetConfig | null) => config is ApplicationWidgetConfig;
export declare function toClientWidgetConfig(app: Application, viewerId?: string): {
    config_id: string;
    application_id: string;
    application: {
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
    surfaces: Partial<Record<string, ApplicationWidgetSurface>>;
    resolved_assets: {
        key: string;
        asset_id: string;
        application_id: string;
        updated_at: string;
        metadata: {
            width: number;
            height: number;
            is_animated: boolean;
        };
    }[];
    updated_at: string;
    owned: boolean;
};
export declare function findWidgetApplications(where: FindOptionsWhere<Application> | FindOptionsWhere<Application>[], take?: number): Promise<(Application & {
    widget_config: ApplicationWidgetConfig | null | undefined;
})[]>;
export declare function canUseWidget(app: Application, userId: string): Promise<boolean>;
export declare function parseIdentityData(raw: unknown): Record<string, string | number>;
export declare function listUserIdentities(userId: string, viewerId?: string): Promise<{
    application_id: string;
    user_id: string;
    username: string | null;
    avatar_hash: null;
    metadata: null;
    profile: {
        username: string | undefined;
        data: {
            dynamic: {
                name: string;
                type: number;
                value: string | number;
            }[];
        };
    };
}[]>;
export declare function snapshotWidget(applicationId: string, userId: string): Promise<{
    name: string;
    content: string;
    attachments: {
        filename: string;
        url: string;
        content_type: string;
    }[];
} | null>;
export {};
//# sourceMappingURL=ApplicationWidgets.d.ts.map