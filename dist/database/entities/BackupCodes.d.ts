import { BaseClass } from "./BaseClass";
import { User } from "./User";
export declare class BackupCode extends BaseClass {
    user: User;
    code: string;
    consumed: boolean;
    expired: boolean;
}
export declare function generateMfaBackupCodes(user_id: string): BackupCode[];
//# sourceMappingURL=BackupCodes.d.ts.map