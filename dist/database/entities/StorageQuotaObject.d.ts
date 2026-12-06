import { BaseEntity } from "typeorm";
export declare class StorageQuotaObject extends BaseEntity {
    namespace: string;
    path: string;
    principal: string;
    category: string;
    bytes: string;
    generation: string;
    pending_operation: string;
    state: string;
}
//# sourceMappingURL=StorageQuotaObject.d.ts.map