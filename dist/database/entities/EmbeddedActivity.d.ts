import { BaseClass, BaseClassWithoutId } from "./BaseClass";
import { Application } from "./Application";
import { Channel } from "./Channel";
import { User } from "./User";
export interface ActivityUrlMapping {
    prefix: string;
    target: string;
}
export interface ActivityAsset {
    id: string;
    name: string;
    type: number;
}
export declare class EmbeddedActivity extends BaseClassWithoutId {
    application_id: string;
    application: Application;
    builtin?: string | null;
    url_mappings: ActivityUrlMapping[];
    config: Record<string, unknown>;
    assets: ActivityAsset[];
    shelf_rank: number;
    on_shelf: boolean;
}
export declare class ActivityInstance extends BaseClass {
    application_id: string;
    application: Application;
    channel_id: string;
    channel: Channel;
    guild_id?: string | null;
    created_at: Date;
    participants: ActivityInstanceParticipant[];
}
export declare class ActivityInstanceParticipant extends BaseClassWithoutId {
    instance_id: string;
    instance: ActivityInstance;
    user_id: string;
    user: User;
    session_id: string;
    nonce?: string | null;
    joined_at: Date;
}
//# sourceMappingURL=EmbeddedActivity.d.ts.map