import { Channel } from "@spacebar/database";
import { Permissions } from "@spacebar/util";
import { EntityManager } from "typeorm";
export declare function requiresMessageSlowmode(channel: Channel, permission: Permissions): boolean;
export declare function messageSlowmodeCooldown(channel: Channel, user_id: string, permission: Permissions, manager?: EntityManager): Promise<number>;
export declare function assertMessageSlowmode(channel: Channel, user_id: string, permission: Permissions, manager?: EntityManager): Promise<void>;
export declare function persistWithMessageSlowmode<T>(channel: Channel, user_id: string, permission: Permissions, persist: (manager?: EntityManager) => Promise<T>, duplicate?: {
    key: string;
    find: (manager: EntityManager) => Promise<T | null>;
}): Promise<T>;
//# sourceMappingURL=Slowmode.d.ts.map