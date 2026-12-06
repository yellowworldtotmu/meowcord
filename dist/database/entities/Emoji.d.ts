import { BaseClass } from "./BaseClass";
import { Application } from "./Application";
import { Guild } from "./Guild";
import { User } from "./User";
export declare class Emoji extends BaseClass {
    animated: boolean;
    available: boolean;
    guild_id: string | null;
    guild: Guild | null;
    application_id: string | null;
    application: Application | null;
    user_id: string;
    user: User;
    managed: boolean;
    name: string;
    version: string;
    require_colons: boolean;
    roles: string[];
    groups: string[];
    toJSON(): any;
}
//# sourceMappingURL=Emoji.d.ts.map