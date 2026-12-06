import { BaseEntity } from "typeorm";
export declare class StorageInventoryRun extends BaseEntity {
    namespace: string;
    epoch: string;
    root_identity: string;
    barrier_digest: string;
    state: string;
    phase: string;
    error_code: string;
    policy: object;
    created_at: Date;
    completed_at: Date;
}
//# sourceMappingURL=StorageInventoryRun.d.ts.map