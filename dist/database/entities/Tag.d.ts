import { BaseClass } from "./BaseClass";
import { Channel } from "./Channel";
export declare class Tag extends BaseClass {
    channel_id: string;
    channel: Channel;
    name: string;
    moderated: boolean;
    emoji_id?: string;
    emoji_name?: string;
    position: number;
    toJSON(): {
        name: string;
        id: string;
        moderated: boolean;
        emoji_id: string | null;
        emoji_name: string | null;
    };
}
//# sourceMappingURL=Tag.d.ts.map