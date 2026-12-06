import type { EntityManager, FindOptionsWhere } from "typeorm";
import { Sticker, StickerPack } from "@spacebar/database";
import { StickerFormatType } from "@spacebar/schemas";
export declare function ensureStandardStickerPacks(): Promise<void>;
export declare const STICKER_PACK_LIMITS: {
    packs: number;
    stickers_per_pack: number;
    file_bytes: number;
};
export declare const isStickerId: (value: unknown) => value is string;
export declare function knownStickerPackId(value: unknown): Promise<string>;
export declare const findStickerPacks: (where?: FindOptionsWhere<StickerPack>) => Promise<StickerPack[]>;
export declare const findPickerStickerPacks: () => Promise<StickerPack[]>;
export declare const findStickerPack: (id: string) => Promise<StickerPack | null>;
export declare const serializeAdminSticker: (sticker: Sticker) => {
    id: string;
    pack_id: string | undefined;
    name: string;
    description: string;
    tags: string;
    format_type: StickerFormatType;
    sort_value: number;
    uploaded: boolean;
    url: string;
};
export declare const serializeAdminStickerPack: (pack: StickerPack) => {
    id: string;
    name: string;
    description: string;
    position: number;
    hidden: boolean;
    cover_sticker_id: string | null;
    stickers: {
        id: string;
        pack_id: string | undefined;
        name: string;
        description: string;
        tags: string;
        format_type: StickerFormatType;
        sort_value: number;
        uploaded: boolean;
        url: string;
    }[];
};
export declare function stickerName(value: string): string;
export declare function assertStickerPackHasRoom(pack_id: string): Promise<void>;
export declare function nextStickerSortValue(pack_id: string): Promise<number>;
export declare function stickerArtFormat(buffer: Buffer): Promise<StickerFormatType>;
export declare function uploadStickerArt(sticker_id: string, dataUri: string): Promise<StickerFormatType>;
export declare function deleteStickerArt(sticker_ids: string[]): Promise<void>;
export declare const STICKER_PACK_COVER_CLEARED: never;
export declare function clearStickerPackCover(manager: EntityManager, sticker_id: string): Promise<void>;
//# sourceMappingURL=StickerPacks.d.ts.map