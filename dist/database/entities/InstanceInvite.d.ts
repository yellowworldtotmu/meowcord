import { BaseEntity } from "typeorm";
export declare class InstanceInvite extends BaseEntity {
    code: string;
    creator_id: string | null;
    staff: boolean;
    note: string | null;
    max_uses: number;
    uses: number;
    created_at: Date;
    expires_at: Date | null;
    revoked_at: Date | null;
    revoked_by: string | null;
}
export declare class InstanceInviteUser extends BaseEntity {
    user_id: string;
    invite_code: string | null;
    inviter_id: string | null;
    joined_at: Date | null;
    bonus_invites: number;
}
//# sourceMappingURL=InstanceInvite.d.ts.map