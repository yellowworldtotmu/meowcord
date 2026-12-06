import { BaseEntity } from "typeorm";
import { Application } from "./Application";
import { Guild } from "./Guild";
export interface ApplicationCommandPermissionOverwrite {
    id: string;
    type: 1 | 2 | 3;
    permission: boolean;
}
export declare class ApplicationCommandPermission extends BaseEntity {
    id: string;
    guild_id: string;
    guild: Guild;
    application_id: string;
    application: Application;
    permissions: ApplicationCommandPermissionOverwrite[];
    toJSON(): {
        id: string;
        application_id: string;
        guild_id: string;
        permissions: ApplicationCommandPermissionOverwrite[];
    };
}
//# sourceMappingURL=ApplicationCommandPermission.d.ts.map