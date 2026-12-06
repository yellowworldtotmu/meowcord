import { BaseEntity } from "typeorm";
export declare class StorageQuotaOperation extends BaseEntity {
    namespace: string;
    id: string;
    path: string;
    principal: string;
    category: string;
    upper_bytes: string;
    prior_bytes: string;
    prior_exists: boolean;
    prior_generation: string;
    state: string;
    actual_bytes: string;
    created_at: Date;
}
//# sourceMappingURL=StorageQuotaOperation.d.ts.map