import { FindOptionsWhere } from "typeorm";
import { InstanceBan } from "@spacebar/database";
declare const router: import("express-serve-static-core").Router;
export declare const IP_BAN_KINDS: readonly ["all", "explicit", "spread"];
export declare const serializeBan: (ban: InstanceBan) => {
    id: string;
    ip: string | null;
    reason: string;
    created_at: Date;
    propagated: boolean;
    user_id: string | null;
    origin_ban_id: string | null;
};
export declare const ipBanFilter: (kindValue: unknown, prefixValue: unknown) => {
    kind: "all" | "explicit" | "spread";
    prefix: string;
    where: FindOptionsWhere<InstanceBan>[];
};
export declare function liftIpBans(ids: string[]): Promise<{
    bans: InstanceBan[];
    spread: number;
}>;
export default router;
//# sourceMappingURL=index.d.ts.map