import { ClientStatus, SetPrivateStatus } from "@spacebar/schemas";
import { Activity } from "@spacebar/util";
export declare const ActivitySchema: {
    $afk: BooleanConstructor;
    status: StringConstructor;
    $activities: ObjectConstructor[];
    $since: NumberConstructor;
};
export interface ActivitySchema {
    afk?: boolean;
    status: SetPrivateStatus;
    activities?: Activity[];
    since?: number;
    client_status?: ClientStatus;
}
//# sourceMappingURL=ActivitySchema.d.ts.map