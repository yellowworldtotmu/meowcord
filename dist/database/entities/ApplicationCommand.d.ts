import { BaseClass } from "./BaseClass";
import type { ApplicationCommandHandlerType, ApplicationCommandOption, ApplicationCommandIndexPermissions, Snowflake, ApplicationIntegrationType, InteractionContextType } from "@spacebar/schemas";
import { ApplicationCommandType } from "@spacebar/schemas/api/bots/ApplicationCommandSchema";
export declare class ApplicationCommand extends BaseClass {
    type?: ApplicationCommandType;
    application_id: Snowflake;
    guild_id?: Snowflake;
    name: string;
    name_localizations?: Record<string, string>;
    description: string;
    description_localizations?: Record<string, string>;
    options: ApplicationCommandOption[];
    default_member_permissions: string | null;
    dm_permission?: boolean;
    permissions?: ApplicationCommandIndexPermissions;
    nsfw?: boolean;
    integration_types?: ApplicationIntegrationType[];
    global_popularity_rank?: number;
    contexts?: InteractionContextType[];
    version: Snowflake;
    handler?: ApplicationCommandHandlerType;
}
//# sourceMappingURL=ApplicationCommand.d.ts.map