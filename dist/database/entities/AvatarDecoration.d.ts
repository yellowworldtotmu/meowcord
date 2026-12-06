import { AvatarDecorationData, PublicAvatarDecorationResponse } from "@spacebar/schemas";
import { BaseClass } from "./BaseClass";
import { User } from "./User";
export declare class AvatarDecoration extends BaseClass {
    asset: string;
    approved: boolean;
    uploader_id: string;
    uploader: User;
    public: boolean;
    allowed_user_ids: string[];
    allowed_guild_ids: string[];
    allowed_role_ids: string[];
    toJSON(): AvatarDecorationData;
    toPublicAvatarDecoration(opts?: {
        available: boolean;
    }): PublicAvatarDecorationResponse;
    canUseAvatarDecoration(user_id: string): Promise<boolean>;
}
//# sourceMappingURL=AvatarDecoration.d.ts.map