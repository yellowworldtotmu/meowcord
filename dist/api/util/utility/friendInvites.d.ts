import { Invite } from "@spacebar/database";
export declare const FRIEND_INVITE_MAX_AGE: number;
export declare const FRIEND_INVITE_MAX_USES = 5;
export declare const FRIEND_INVITE_ACTIVE_LIMIT = 5;
export declare function listFriendInvites(user_id: string): Promise<Invite[]>;
export declare function createFriendInvite(user_id: string): Promise<Invite>;
export declare function revokeFriendInvites(user_id: string): Promise<Invite[]>;
export declare function acceptFriendInvite(invite: Invite, user_id: string): Promise<{
    new_friend: boolean;
}>;
//# sourceMappingURL=friendInvites.d.ts.map