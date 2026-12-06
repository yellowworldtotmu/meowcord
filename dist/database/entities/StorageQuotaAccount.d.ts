import { BaseEntity } from "typeorm";
export declare class StorageQuotaAccount extends BaseEntity {
    namespace: string;
    key: string;
    used_bytes: string;
    reserved_bytes: string;
    used_objects: string;
    reserved_objects: string;
    state: string;
}
//# sourceMappingURL=StorageQuotaAccount.d.ts.map