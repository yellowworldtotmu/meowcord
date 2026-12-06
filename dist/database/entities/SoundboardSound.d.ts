import { BaseClass } from "./BaseClass";
import { Guild } from "./Guild";
import { User } from "./User";
export declare class SoundboardSound extends BaseClass {
    guild_id: string;
    guild: Guild;
    name: string;
    volume: number;
    emoji_id: string | null;
    emoji_name: string | null;
    user_id: string | null;
    user?: User | null;
    available: boolean;
    toJSON(): {
        sound_id: string;
        name: string;
        volume: number;
        emoji_id: string | null;
        emoji_name: string | null;
        guild_id: string;
        available: boolean;
        user_id: string | undefined;
        user: import("../../schemas").PublicUser | undefined;
    };
}
//# sourceMappingURL=SoundboardSound.d.ts.map