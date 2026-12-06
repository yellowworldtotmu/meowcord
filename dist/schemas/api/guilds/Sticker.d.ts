import { Snowflake } from "../../Identifiers";
import { PartialUser } from "../users";
export type StickersResponse = StickerResponse[];
export interface StickerResponse {
    id: Snowflake;
    pack_id?: Snowflake;
    name: string;
    description: string | null;
    tags: string;
    type: StickerType;
    format_type: StickerFormatType;
    available?: boolean;
    guild_id?: Snowflake;
    user?: PartialUser;
    sort_value?: number;
}
export declare enum StickerType {
    STANDARD = 1,
    GUILD = 2
}
export declare enum StickerFormatType {
    PNG = 1,
    APNG = 2,
    LOTTIE = 3,
    GIF = 4
}
//# sourceMappingURL=Sticker.d.ts.map