import { Request } from "express";
import { Application, ApplicationCommand } from "@spacebar/database";
import { ApplicationCommandType } from "@spacebar/schemas";
export declare function assertCanManageCommands(req: Request): Promise<Application>;
export declare function serializeCommand(command: ApplicationCommand): {
    id: string;
    application_id: string;
    version: string;
    default_member_permissions: string | null;
    type: ApplicationCommandType;
    name: string;
    name_localizations: Record<string, string> | null;
    description: string;
    description_localizations: Record<string, string> | null;
    guild_id: string;
    options?: import("@spacebar/schemas").ApplicationCommandOption[] | undefined;
    contexts: import("@spacebar/schemas").InteractionContextType[] | null;
    integration_types: 0[] | import("@spacebar/schemas").ApplicationIntegrationType[];
    nsfw: boolean;
    handler?: import("@spacebar/schemas").ApplicationCommandHandlerType | undefined;
} | {
    id: string;
    application_id: string;
    version: string;
    default_member_permissions: string | null;
    type: ApplicationCommandType;
    name: string;
    name_localizations: Record<string, string> | null;
    description: string;
    description_localizations: Record<string, string> | null;
    dm_permission: boolean;
    options?: import("@spacebar/schemas").ApplicationCommandOption[] | undefined;
    contexts: import("@spacebar/schemas").InteractionContextType[] | null;
    integration_types: 0[] | import("@spacebar/schemas").ApplicationIntegrationType[];
    nsfw: boolean;
    handler?: import("@spacebar/schemas").ApplicationCommandHandlerType | undefined;
};
export declare function emitCommandIndexUpdate(applicationId: string, guildId?: string): Promise<void>;
export declare function buildCommandIndex(applicationIds: string[], scope: {
    guildId?: string;
    context?: number;
    integrationType?: number;
    userId?: string;
}): Promise<{
    applications: {
        id: string;
        permissions: {
            user?: boolean | undefined;
            roles?: {
                [k: string]: boolean;
            } | undefined;
            channels?: {
                [k: string]: boolean;
            } | undefined;
        } | undefined;
        name: string;
        description: string;
        icon: string | null;
        flags: number;
        bot_id: string | undefined;
        bot: import("@spacebar/schemas").PublicUser | undefined;
    }[];
    application_commands: ({
        id: string;
        application_id: string;
        version: string;
        default_member_permissions: string | null;
        type: ApplicationCommandType;
        name: string;
        name_localizations: Record<string, string> | null;
        description: string;
        description_localizations: Record<string, string> | null;
        options?: import("@spacebar/schemas").ApplicationCommandOption[] | undefined;
        contexts: import("@spacebar/schemas").InteractionContextType[] | null;
        integration_types: 0[] | import("@spacebar/schemas").ApplicationIntegrationType[];
        nsfw: boolean;
        handler?: import("@spacebar/schemas").ApplicationCommandHandlerType | undefined;
        guild_id: string | undefined;
        permissions: {
            user?: boolean | undefined;
            roles?: {
                [k: string]: boolean;
            } | undefined;
            channels?: {
                [k: string]: boolean;
            } | undefined;
        } | undefined;
    } | {
        id: string;
        application_id: string;
        version: string;
        default_member_permissions: string | null;
        type: ApplicationCommandType;
        name: string;
        name_localizations: Record<string, string> | null;
        description: string;
        description_localizations: Record<string, string> | null;
        dm_permission: boolean;
        options?: import("@spacebar/schemas").ApplicationCommandOption[] | undefined;
        contexts: import("@spacebar/schemas").InteractionContextType[] | null;
        integration_types: 0[] | import("@spacebar/schemas").ApplicationIntegrationType[];
        nsfw: boolean;
        handler?: import("@spacebar/schemas").ApplicationCommandHandlerType | undefined;
        guild_id: string | undefined;
        permissions: {
            user?: boolean | undefined;
            roles?: {
                [k: string]: boolean;
            } | undefined;
            channels?: {
                [k: string]: boolean;
            } | undefined;
        } | undefined;
    })[];
    version: string;
}>;
export declare function canUseCommand(command: ApplicationCommand, guildId: string, userId: string, roleIds: string[], channelId: string): Promise<{
    allowed: boolean;
    explicit: boolean;
}>;
export declare function commandPermissionsListRouter(): import("express-serve-static-core").Router;
export declare function commandPermissionsRouter(): import("express-serve-static-core").Router;
export declare function commandListRouter(): import("express-serve-static-core").Router;
export declare function commandRouter(): import("express-serve-static-core").Router;
//# sourceMappingURL=ApplicationCommands.d.ts.map