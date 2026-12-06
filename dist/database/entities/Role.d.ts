import { BaseClass } from "./BaseClass";
import { Guild } from "./Guild";
import { RoleColors } from "@spacebar/schemas";
export declare class Role extends BaseClass {
    guild_id: string;
    guild: Guild;
    color: number;
    hoist: boolean;
    managed: boolean;
    mentionable: boolean;
    name: string;
    permissions: string;
    position: number;
    icon?: string;
    unicode_emoji?: string;
    tags?: {
        bot_id?: string;
        integration_id?: string;
        premium_subscriber?: boolean;
    };
    flags: number;
    version: string;
    colors: RoleColors;
    toJSON(): Role;
}
//# sourceMappingURL=Role.d.ts.map