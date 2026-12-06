import { BaseClass } from "./BaseClass";
import { Sticker } from "./Sticker";
export declare class StickerPack extends BaseClass {
    name: string;
    description?: string;
    banner_asset_id?: string;
    stickers: Sticker[];
    sku_id?: string;
    cover_sticker_id?: string;
    cover_sticker?: Sticker;
    position: number;
    hidden: boolean;
}
//# sourceMappingURL=StickerPack.d.ts.map