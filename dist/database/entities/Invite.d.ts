import { BaseClassWithoutId } from "./BaseClass";
import { Channel } from "./Channel";
import { Guild } from "./Guild";
import { User } from "./User";
import { PublicInvite } from "@spacebar/schemas/api/guilds/Invite";
export declare const PublicInviteRelation: string[];
export declare class Invite extends BaseClassWithoutId {
    code: string;
    temporary: boolean;
    uses: number;
    max_uses: number;
    max_age: number;
    created_at: Date;
    expires_at?: Date;
    guild_id: string;
    guild: Guild;
    channel_id: string;
    channel: Channel;
    inviter_id?: string;
    inviter: User;
    target_user_id: string;
    target_user?: string;
    target_user_type?: number;
    vanity_url?: boolean;
    flags: number;
    isExpired(): boolean;
    loadGroupRecipients(): Promise<this>;
    isFriendInvite(): boolean;
    toPublicJSON(): PublicInvite;
    toMetadataJSON(): PublicInvite & {
        uses: number;
        max_uses: number;
        max_age: number;
        temporary: boolean;
        created_at: string;
    };
    static resolveCode(code: string): Promise<string>;
    static joinGuild(user_id: string, code: string): Promise<{
        invite: Invite;
        new_member: boolean;
    }>;
}
//# sourceMappingURL=Invite.d.ts.map