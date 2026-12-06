import { User } from "../../database/entities";
export declare class MinimalPublicUserDTO {
    avatar?: string | null;
    discriminator: string;
    id: string;
    public_flags: number;
    username: string;
    badge_ids?: string[] | null;
    constructor(user: User);
}
//# sourceMappingURL=UserDTO.d.ts.map