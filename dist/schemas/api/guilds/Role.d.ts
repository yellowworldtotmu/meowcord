import { Snowflake } from "../../Identifiers";
export interface RoleResponse {
    id: Snowflake;
    name: string;
    description: string | null;
    color: number;
    colors: RoleColors;
    hoist: boolean;
    icon?: string | null;
    unicode_emoji?: string | null;
    position: number;
    permissions: string;
    managed: boolean;
    mentionable: boolean;
    flags?: number;
    tags?: RoleTags;
}
export type RoleListResponse = RoleResponse[];
export declare class RoleColors {
    primary_color: number;
    secondary_color: number | undefined;
    tertiary_color?: number | undefined;
    toJSON(): RoleColors;
}
export declare class RoleTags {
    bot_id?: Snowflake;
    integration_id?: Snowflake;
    subscription_listing_id?: Snowflake;
    premium_subscriber?: boolean | null;
    available_for_purchase?: boolean | null;
    guild_connections?: boolean | null;
    toJSON(): RoleTags;
}
//# sourceMappingURL=Role.d.ts.map