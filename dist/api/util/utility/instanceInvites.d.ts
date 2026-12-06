import { InstanceInvite, User } from "@spacebar/database";
export declare const INVITE_CODE: RegExp;
export type InviteState = "active" | "revoked" | "expired" | "used_up";
type InviteRow = Pick<InstanceInvite, "code" | "creator_id" | "staff" | "note" | "max_uses" | "uses" | "created_at" | "expires_at" | "revoked_at">;
export declare const newInviteCode: () => string;
export declare const isInviteCode: (code: unknown) => code is string;
export declare function inviteState(invite: InviteRow, now?: Date): InviteState;
export declare const serializeInvite: (invite: InviteRow, now?: Date) => {
    code: string;
    creator_id: string | null;
    staff: boolean;
    note: string | null;
    max_uses: number;
    uses: number;
    created_at: string;
    expires_at: string | null;
    revoked_at: string | null;
    state: InviteState;
};
export declare const inviteSettings: () => {
    perUser: number;
    minAccountAgeDays: number;
    maxUsesPerInvite: number;
    maxAgeDays: number;
};
export declare function computeQuota({ createdAt, bonus, used, reserved, now }: {
    createdAt: Date;
    bonus: number;
    used: number;
    reserved: number;
    now?: Date;
}): {
    total: number;
    used: number;
    reserved: number;
    available: number;
    bonus: number;
    eligible: boolean;
    eligible_at: string;
};
export declare function userInviteQuota(user: {
    id: string;
    created_at: Date;
}, now?: Date): Promise<{
    total: number;
    used: number;
    reserved: number;
    available: number;
    bonus: number;
    eligible: boolean;
    eligible_at: string;
}>;
export declare function userInviteOptions(available: number): {
    max_uses: number;
    max_age_seconds: number;
};
export declare function createUserInvite(user: {
    id: string;
    created_at: Date;
}, request: {
    max_uses?: number;
    max_age_seconds?: number;
}): Promise<InstanceInvite>;
export declare function createStaffInvite(creatorId: string, request: {
    max_uses?: number;
    max_age_seconds?: number;
    note?: string | null;
}): Promise<InstanceInvite>;
export declare function revokeInvite(code: string, actorId: string): Promise<void>;
export declare function findUsableInvite(code: unknown, now?: Date): Promise<{
    invite: InstanceInvite;
    creator: User;
} | {
    invite: InstanceInvite;
    creator: null;
} | null>;
export declare function claimInvite(code: string): Promise<{
    code: string;
    creator_id: string | null;
} | null>;
export declare function releaseInvite(code: string): Promise<void>;
export declare function recordInvitedUser(userId: string, claimed: {
    code: string;
    creator_id: string | null;
}): Promise<void>;
export declare function setBonusInvites(userId: string, bonus: number): Promise<void>;
export declare const branchBelowUser: (userId: string) => Promise<string[]>;
export declare const branchBelowInvite: (code: string) => Promise<string[]>;
export declare const joinedWithInvite: (code: string) => Promise<string[]>;
export declare function disableAccounts(ids: string[], actorId: string): Promise<{
    disabled: number;
    skipped: number;
}>;
export declare function inviteUserSummaries(ids: string[]): Promise<Map<string, {
    id: string;
    username: string;
    global_name: string | null;
    avatar: string | null;
    disabled: boolean;
    created_at: string;
}>>;
export declare function adminInviteRows(invites: InstanceInvite[], now?: Date): Promise<{
    code: string;
    creator_id: string | null;
    staff: boolean;
    note: string | null;
    max_uses: number;
    uses: number;
    created_at: string;
    expires_at: string | null;
    revoked_at: string | null;
    state: InviteState;
    creator: {
        id: string;
        username: string;
        global_name: string | null;
        avatar: string | null;
        disabled: boolean;
        created_at: string;
    } | null;
    joined: number;
}[]>;
export interface InviteTreeNode {
    user: {
        id: string;
        username?: string;
        global_name?: string | null;
        avatar?: string | null;
        disabled?: boolean;
        created_at?: string;
    };
    invite_code: string | null;
    joined_at: string | null;
    children: InviteTreeNode[];
}
export declare function inviteTreeBelow(userId: string, maxDepth?: number, limit?: number): Promise<{
    tree: InviteTreeNode[];
    shown: number;
}>;
export declare function inviteChainAbove(userId: string, maxDepth?: number): Promise<{
    user_id: string;
    inviter_id: string | null;
    invite_code: string | null;
    joined_at: Date | null;
}[]>;
export {};
//# sourceMappingURL=instanceInvites.d.ts.map