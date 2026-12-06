import { BaseClass } from "./BaseClass";
import { Guild } from "./Guild";
import { User } from "./User";
import { StickerFormatType, StickerType } from "@spacebar/schemas";
export declare class Sticker extends BaseClass {
    name: string;
    version: string;
    description?: string;
    available?: boolean;
    tags?: string;
    pack_id?: string;
    pack: import("./StickerPack").StickerPack;
    guild_id?: string;
    guild?: Guild;
    user_id?: string;
    user?: User;
    type: StickerType;
    format_type: StickerFormatType;
    sort_value?: number;
    pack_upload: boolean;
    toJSON(): any;
}
//# sourceMappingURL=Sticker.d.ts.map