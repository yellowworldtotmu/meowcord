"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STICKER_PACK_COVER_CLEARED = exports.serializeAdminStickerPack = exports.serializeAdminSticker = exports.findStickerPack = exports.findPickerStickerPacks = exports.findStickerPacks = exports.isStickerId = exports.STICKER_PACK_LIMITS = void 0;
exports.ensureStandardStickerPacks = ensureStandardStickerPacks;
exports.knownStickerPackId = knownStickerPackId;
exports.stickerName = stickerName;
exports.assertStickerPackHasRoom = assertStickerPackHasRoom;
exports.nextStickerSortValue = nextStickerSortValue;
exports.stickerArtFormat = stickerArtFormat;
exports.uploadStickerArt = uploadStickerArt;
exports.deleteStickerArt = deleteStickerArt;
exports.clearStickerPackCover = clearStickerPackCover;
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
let importing;
let lastAttempt = 0;
function ensureStandardStickerPacks() {
    if (!util_1.Config.get().externalRequests.discordStickerPacks)
        return Promise.resolve();
    if (importing)
        return importing;
    if (Date.now() - lastAttempt < 60 * 60 * 1000)
        return Promise.resolve();
    importing = (async () => {
        lastAttempt = Date.now();
        if ((await database_1.StickerPack.count()) > 0)
            return;
        const upstream = process.env.STICKER_PACKS_UPSTREAM ?? "https://discord.com/api/v9/sticker-packs";
        if (upstream === "off")
            return;
        const url = new URL(upstream);
        if (url.protocol !== "https:" || url.username || url.password || url.port)
            return;
        if (url.hostname !== "discord.com" && !util_1.Config.get().externalRequests.thirdParty)
            return;
        const response = await fetch(upstream, {
            signal: AbortSignal.timeout(15000),
            redirect: "error",
        });
        if (!response.ok)
            throw new Error(`sticker pack import failed with ${response.status}`);
        const { sticker_packs } = (await response.json());
        await (0, database_1.getDatabase)().transaction(async (manager) => {
            for (const pack of sticker_packs) {
                await manager.insert(database_1.StickerPack, {
                    id: pack.id,
                    sku_id: pack.sku_id,
                    name: pack.name,
                    description: pack.description,
                    banner_asset_id: pack.banner_asset_id,
                });
                await manager.insert(database_1.Sticker, pack.stickers.map((sticker) => ({
                    id: sticker.id,
                    name: sticker.name,
                    description: sticker.description ?? undefined,
                    tags: sticker.tags,
                    type: schemas_1.StickerType.STANDARD,
                    format_type: sticker.format_type,
                    available: true,
                    pack_id: pack.id,
                    sort_value: sticker.sort_value,
                })));
                if (pack.cover_sticker_id)
                    await manager.query(`UPDATE sticker_packs SET cover_sticker_id = CAST($1 AS varchar), "coverStickerId" = CAST($1 AS bigint) WHERE id = $2`, [
                        pack.cover_sticker_id,
                        pack.id,
                    ]);
            }
        });
        console.log(`[StickerPacks] imported ${sticker_packs.length} standard sticker packs`);
    })()
        .catch((error) => console.error("[StickerPacks]", error))
        .finally(() => {
        importing = undefined;
    });
    return importing;
}
exports.STICKER_PACK_LIMITS = {
    packs: 500,
    stickers_per_pack: 200,
    file_bytes: 4 * 1024 * 1024,
};
const MAX_ID = 9223372036854775807n;
const STICKER_FORMATS = {
    "image/png": schemas_1.StickerFormatType.PNG,
    "image/webp": schemas_1.StickerFormatType.PNG,
    "image/apng": schemas_1.StickerFormatType.APNG,
    "image/gif": schemas_1.StickerFormatType.GIF,
};
const EMBEDDED_IMAGE = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+={0,2}$/i;
const OUTSIDE_ADDRESS = /https?:|^(?:\/\/|file:|ftp:)/i;
const STICKER_ORDER = { sort_value: "ASC", id: "ASC" };
const isStickerId = (value) => typeof value === "string" && /^\d{1,20}$/.test(value) && BigInt(value) <= MAX_ID;
exports.isStickerId = isStickerId;
async function knownStickerPackId(value) {
    if (!(0, exports.isStickerId)(value) || !(await database_1.StickerPack.existsBy({ id: value })))
        throw new HTTPError_1.HTTPError("Unknown sticker pack", 404);
    return value;
}
const findStickerPacks = (where = {}) => database_1.StickerPack.find({
    where,
    relations: { stickers: true },
    order: { position: "ASC", id: "ASC", stickers: STICKER_ORDER },
});
exports.findStickerPacks = findStickerPacks;
const findPickerStickerPacks = async () => (await (0, exports.findStickerPacks)({ hidden: false })).filter((pack) => pack.stickers.length);
exports.findPickerStickerPacks = findPickerStickerPacks;
const findStickerPack = (id) => database_1.StickerPack.findOne({
    where: { id },
    relations: { stickers: true },
    order: { stickers: STICKER_ORDER },
});
exports.findStickerPack = findStickerPack;
const serializeAdminSticker = (sticker) => ({
    id: sticker.id,
    pack_id: sticker.pack_id,
    name: sticker.name,
    description: sticker.description ?? "",
    tags: sticker.tags ?? "",
    format_type: sticker.format_type,
    sort_value: sticker.sort_value ?? 0,
    uploaded: sticker.pack_upload ?? false,
    url: `${util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "")}/stickers/${sticker.id}?v=${sticker.version ?? 0}`,
});
exports.serializeAdminSticker = serializeAdminSticker;
const serializeAdminStickerPack = (pack) => ({
    id: pack.id,
    name: pack.name,
    description: pack.description ?? "",
    position: pack.position ?? 0,
    hidden: pack.hidden ?? false,
    cover_sticker_id: pack.cover_sticker_id ?? null,
    stickers: (pack.stickers ?? []).map(exports.serializeAdminSticker),
});
exports.serializeAdminStickerPack = serializeAdminStickerPack;
function stickerName(value) {
    const name = value.trim();
    if (name.length < 2)
        throw new HTTPError_1.HTTPError("A sticker name needs at least 2 characters", 400);
    return name;
}
async function assertStickerPackHasRoom(pack_id) {
    if ((await database_1.Sticker.count({ where: { pack_id } })) >= exports.STICKER_PACK_LIMITS.stickers_per_pack)
        throw new HTTPError_1.HTTPError(`A pack holds up to ${exports.STICKER_PACK_LIMITS.stickers_per_pack} stickers`, 400);
}
async function nextStickerSortValue(pack_id) {
    const last = await database_1.Sticker.findOne({ where: { pack_id }, order: { sort_value: "DESC" }, select: { id: true, sort_value: true } });
    return Math.min((last?.sort_value ?? -1) + 1, 2147483647);
}
function assertSelfContainedLottie(buffer) {
    let animation;
    try {
        animation = JSON.parse(buffer.toString("utf8"));
    }
    catch {
        throw new HTTPError_1.HTTPError("Sticker artwork is not a valid Lottie file", 400);
    }
    if (!animation || !Array.isArray(animation.layers) || !(Number(animation.w) >= 1) || !(Number(animation.h) >= 1) || !(Number(animation.fr) > 0))
        throw new HTTPError_1.HTTPError("Sticker artwork is not a valid Lottie file", 400);
    const pending = [animation];
    while (pending.length) {
        const value = pending.pop();
        if (typeof value === "string" && OUTSIDE_ADDRESS.test(value))
            throw new HTTPError_1.HTTPError("A Lottie sticker can't load anything from another address", 400);
        if (value && typeof value === "object")
            pending.push(...Object.values(value));
    }
    for (const asset of Array.isArray(animation.assets) ? animation.assets : [])
        if (asset?.u || (asset?.p && !EMBEDDED_IMAGE.test(asset.p)))
            throw new HTTPError_1.HTTPError("A Lottie sticker has to embed its images", 400);
}
async function stickerArtFormat(buffer) {
    if (buffer[0] === 0x7b) {
        assertSelfContainedLottie(buffer);
        return schemas_1.StickerFormatType.LOTTIE;
    }
    const format = STICKER_FORMATS[(await (0, file_type_1.fileTypeFromBuffer)(buffer))?.mime ?? ""];
    if (!format)
        throw new HTTPError_1.HTTPError("Sticker artwork has to be a PNG, APNG, GIF, WebP or Lottie JSON file", 400);
    return format;
}
async function uploadStickerArt(sticker_id, dataUri) {
    const match = /^data:([\w.+/-]*);base64,([a-z0-9+/]+={0,2})$/i.exec(dataUri);
    if (!match)
        throw new HTTPError_1.HTTPError("file_data must be a base64 data: URI", 400);
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > exports.STICKER_PACK_LIMITS.file_bytes)
        throw new HTTPError_1.HTTPError(`Sticker artwork has to be ${exports.STICKER_PACK_LIMITS.file_bytes / 1048576} MiB or smaller`, 400);
    const format = await stickerArtFormat(buffer);
    await (0, util_1.uploadFile)(`/stickers/${sticker_id}`, {
        buffer,
        mimetype: format === schemas_1.StickerFormatType.LOTTIE ? "application/json" : match[1] || "application/octet-stream",
        originalname: "sticker",
    }).catch((error) => {
        throw new HTTPError_1.HTTPError(`file_data: ${error?.message ?? "the CDN refused the file"}`, 400);
    });
    return format;
}
async function deleteStickerArt(sticker_ids) {
    const queue = sticker_ids.values();
    await Promise.all(Array.from({ length: 8 }, async () => {
        for (const id of queue)
            await (0, util_1.deleteFile)(`/stickers/${id}`).catch(() => undefined);
    }));
}
exports.STICKER_PACK_COVER_CLEARED = { cover_sticker_id: null, cover_sticker: null };
async function clearStickerPackCover(manager, sticker_id) {
    await manager.update(database_1.StickerPack, { cover_sticker_id: sticker_id }, exports.STICKER_PACK_COVER_CLEARED);
    await manager.update(database_1.StickerPack, { cover_sticker: { id: sticker_id } }, exports.STICKER_PACK_COVER_CLEARED);
}
//# sourceMappingURL=StickerPacks.js.map