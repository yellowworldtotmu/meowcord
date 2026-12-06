import { BaseClass, BaseClassWithoutId } from "./BaseClass";
import { User } from "./User";
export declare class StaffRole extends BaseClass {
    name: string;
    color?: number | null;
    rights: string;
    position: number;
    show_badge: boolean;
    created_at: Date;
}
export declare class StaffRoleMember extends BaseClassWithoutId {
    user_id: string;
    user: User;
    role_id: string;
    role: StaffRole;
    assigned_by?: string | null;
    assigned_at: Date;
}
//# sourceMappingURL=StaffRole.d.ts.map