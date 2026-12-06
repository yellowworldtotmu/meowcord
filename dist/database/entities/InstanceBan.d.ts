import { BaseClass } from "./BaseClass";
type BanLookup = {
    userId?: string;
    ipAddress?: string;
    fingerprint?: string;
};
export declare class InstanceBan extends BaseClass {
    created_at: Date;
    reason: string;
    user_id?: string;
    fingerprint?: string;
    ip_address?: string;
    is_allowlisted: boolean;
    is_from_other_instance_ban: boolean;
    origin_instance_ban_id?: string;
    origin_instance_ban?: InstanceBan;
    static sharedAddress(ipAddress?: string): boolean;
    private static matching;
    static spreadReason(origin: InstanceBan): string;
    static readonly SPREAD_ADDRESS_MS: number;
    static live(ban: InstanceBan, now?: number): boolean;
    static hasInstanceBans(opts: BanLookup): Promise<boolean>;
    static findInstanceBans(opts: BanLookup & {
        propagateBan?: boolean;
    }): Promise<string[]>;
}
export {};
//# sourceMappingURL=InstanceBan.d.ts.map