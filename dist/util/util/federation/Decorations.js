"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readRemoteDecorationItem = exports.readRemoteProfileEffectItem = exports.localEffectArt = exports.collectibleSkus = exports.customNameplateAsset = exports.readRemoteNameplate = exports.readRemoteDecoration = exports.remoteDecorationSku = exports.remoteSkuOrigin = exports.readCollectibles = exports.readProfileEffect = exports.readNameplate = exports.readDecoration = exports.decorationKey = exports.RemoteCollectibleType = exports.DECORATION_ART_MAX_BYTES = exports.NAMEPLATE_PALETTE = exports.NAMEPLATE_ASSET = exports.DECORATION_ASSET = exports.EFFECT_FIELD = exports.COLLECTIBLES_FIELD = exports.DECORATION_FIELD = void 0;
exports.localizeDecorations = localizeDecorations;
exports.canonicalizeDecorations = canonicalizeDecorations;
const Protocol_1 = require("./Protocol");
exports.DECORATION_FIELD = "avatar_decoration_data";
exports.COLLECTIBLES_FIELD = "collectibles";
exports.EFFECT_FIELD = "profile_effect";
exports.DECORATION_ASSET = /^(?:a_)?[0-9a-f]{32}$/;
exports.NAMEPLATE_ASSET = /^nameplates\/(?:[^/\s?#\\]{1,128}\/){1,4}$/;
exports.NAMEPLATE_PALETTE = /^[a-z_]{1,32}$/;
exports.DECORATION_ART_MAX_BYTES = 10 * 1024 * 1024;
exports.RemoteCollectibleType = {
    AVATAR_DECORATION: 0,
    PROFILE_EFFECT: 1,
    NAMEPLATE: 2,
    PROFILE_FRAME: 3,
};
const SKU = /^\d{1,20}$/;
const MAX_DEPTH = 64;
const MAX_PROFILE_COLLECTIBLES = 8;
const WATCHED_FIELDS = [exports.DECORATION_FIELD, exports.COLLECTIBLES_FIELD, exports.EFFECT_FIELD];
const decorationKey = (ref) => `${ref.type ?? exports.RemoteCollectibleType.AVATAR_DECORATION}:${ref.instance ?? ""}:${ref.sku}:${ref.asset}`;
exports.decorationKey = decorationKey;
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const liveExpiry = (value, now) => {
    if (value === null || value === undefined)
        return null;
    const at = typeof value === "number" && Number.isSafeInteger(value) && value > 0
        ? value < 1e11
            ? value * 1000
            : value
        : typeof value === "string" && value.length <= 64
            ? Date.parse(value)
            : Number.NaN;
    if (Number.isNaN(at) || at <= now)
        return undefined;
    return value;
};
const readDecoration = (value, now = Date.now()) => {
    if (!isObject(value))
        return null;
    const { asset, sku_id, expires_at } = value;
    if (typeof asset !== "string" || !exports.DECORATION_ASSET.test(asset) || typeof sku_id !== "string" || !SKU.test(sku_id))
        return null;
    const expiry = liveExpiry(expires_at, now);
    return expiry === undefined ? null : { asset, sku_id, expires_at: expiry };
};
exports.readDecoration = readDecoration;
const readNameplate = (value, now = Date.now()) => {
    if (!isObject(value))
        return null;
    const { asset, sku_id, label, palette, expires_at } = value;
    if (typeof asset !== "string" || !exports.NAMEPLATE_ASSET.test(asset) || asset.includes("/../") || typeof sku_id !== "string" || !SKU.test(sku_id))
        return null;
    if (typeof palette !== "string" || !exports.NAMEPLATE_PALETTE.test(palette))
        return null;
    const expiry = liveExpiry(expires_at, now);
    if (expiry === undefined)
        return null;
    return { asset, sku_id, label: typeof label === "string" ? label.slice(0, 256) : "", palette, expires_at: expiry };
};
exports.readNameplate = readNameplate;
const readProfileEffect = (value, now = Date.now()) => {
    if (!isObject(value) || typeof value.id !== "string" || !SKU.test(value.id))
        return null;
    const expiry = liveExpiry(value.expires_at, now);
    return expiry === undefined ? null : { id: value.id, expires_at: expiry };
};
exports.readProfileEffect = readProfileEffect;
const readProfileCollectible = (value, now) => {
    const { sku_id, type } = value;
    if (typeof sku_id !== "string" || !SKU.test(sku_id) || (type !== exports.RemoteCollectibleType.PROFILE_EFFECT && type !== exports.RemoteCollectibleType.PROFILE_FRAME))
        return null;
    const expiry = liveExpiry(value.expires_at, now);
    return expiry === undefined ? null : { sku_id, type, expires_at: expiry };
};
const readCollectibles = (value, now = Date.now()) => (isObject(value) ? { nameplate: (0, exports.readNameplate)(value.nameplate, now) } : null);
exports.readCollectibles = readCollectibles;
const remoteSkuOrigin = (value, sender) => {
    if (typeof value !== "string")
        return null;
    if (SKU.test(value))
        return { sku: value, instance: sender };
    const parsed = (0, Protocol_1.parseCanonicalId)(value);
    return parsed && SKU.test(parsed.id) ? { sku: parsed.id, instance: parsed.instance } : null;
};
exports.remoteSkuOrigin = remoteSkuOrigin;
const remoteDecorationSku = (value, sender) => {
    const origin = (0, exports.remoteSkuOrigin)(value, sender);
    return origin?.instance === sender ? origin.sku : null;
};
exports.remoteDecorationSku = remoteDecorationSku;
const sourced = (value, key, sender, read) => {
    if (!isObject(value))
        return null;
    const origin = (0, exports.remoteSkuOrigin)(value[key], sender);
    const data = origin ? read({ ...value, [key]: origin.sku }) : null;
    return origin && data ? { data, instance: origin.instance } : null;
};
const fromSender = (found, sender) => (found?.instance === sender ? found.data : null);
const readRemoteDecoration = (value, sender, now = Date.now()) => fromSender(sourced(value, "sku_id", sender, (raw) => (0, exports.readDecoration)(raw, now)), sender);
exports.readRemoteDecoration = readRemoteDecoration;
const readRemoteNameplate = (value, sender, now = Date.now()) => fromSender(sourced(value, "sku_id", sender, (raw) => (0, exports.readNameplate)(raw, now)), sender);
exports.readRemoteNameplate = readRemoteNameplate;
const customNameplateAsset = (sku) => `nameplates/custom/${sku}/`;
exports.customNameplateAsset = customNameplateAsset;
const collectibleHolders = (value) => {
    const holders = [];
    const visit = (node, depth) => {
        if (depth > MAX_DEPTH)
            return;
        if (Array.isArray(node)) {
            for (const entry of node)
                visit(entry, depth + 1);
            return;
        }
        if (!isObject(node))
            return;
        if (WATCHED_FIELDS.some((key) => Object.hasOwn(node, key)))
            holders.push(node);
        for (const [key, child] of Object.entries(node))
            if (!WATCHED_FIELDS.includes(key) && child && typeof child === "object")
                visit(child, depth + 1);
    };
    visit(value, 0);
    return holders;
};
const readHolder = (holder, sender, now) => {
    const collectibles = holder[exports.COLLECTIBLES_FIELD];
    return {
        decoration: sourced(holder[exports.DECORATION_FIELD], "sku_id", sender, (raw) => (0, exports.readDecoration)(raw, now)),
        nameplate: isObject(collectibles) ? sourced(collectibles.nameplate, "sku_id", sender, (raw) => (0, exports.readNameplate)(raw, now)) : null,
        effect: sourced(holder[exports.EFFECT_FIELD], "id", sender, (raw) => (0, exports.readProfileEffect)(raw, now)),
        profile: Array.isArray(collectibles)
            ? collectibles.slice(0, MAX_PROFILE_COLLECTIBLES).flatMap((entry) => sourced(entry, "sku_id", sender, (raw) => readProfileCollectible(raw, now)) ?? [])
            : [],
    };
};
const decorationRef = (found) => ({
    sku: found.data.sku_id,
    asset: found.data.asset,
    type: exports.RemoteCollectibleType.AVATAR_DECORATION,
    instance: found.instance,
});
const nameplateRef = (found) => ({ sku: found.data.sku_id, asset: found.data.asset, type: exports.RemoteCollectibleType.NAMEPLATE, instance: found.instance });
const effectRef = (found) => ({ sku: found.data.id, asset: "", type: exports.RemoteCollectibleType.PROFILE_EFFECT, instance: found.instance });
const profileRef = (found) => ({ sku: found.data.sku_id, asset: "", type: found.data.type, instance: found.instance });
const refsOf = ({ decoration, nameplate, effect, profile }) => [
    ...(decoration ? [decorationRef(decoration)] : []),
    ...(nameplate ? [nameplateRef(nameplate)] : []),
    ...(effect ? [effectRef(effect)] : []),
    ...profile.map(profileRef),
];
async function localizeDecorations(value, sender, resolve, now = Date.now()) {
    const holders = collectibleHolders(value);
    if (!holders.length)
        return value;
    const parsed = holders.map((holder) => readHolder(holder, sender, now));
    const wanted = new Map(parsed.flatMap((entry) => refsOf(entry).map((ref) => [(0, exports.decorationKey)(ref), ref])));
    const local = wanted.size ? await resolve([...wanted.values()]).catch(() => new Map()) : new Map();
    const localSku = (ref) => {
        const found = local.get((0, exports.decorationKey)(ref));
        return found && SKU.test(found) ? found : null;
    };
    holders.forEach((holder, index) => {
        const { decoration, nameplate, effect, profile } = parsed[index];
        if (Object.hasOwn(holder, exports.DECORATION_FIELD)) {
            const sku_id = decoration && localSku(decorationRef(decoration));
            holder[exports.DECORATION_FIELD] = decoration && sku_id ? { ...decoration.data, sku_id } : null;
        }
        if (Object.hasOwn(holder, exports.EFFECT_FIELD)) {
            const id = effect && localSku(effectRef(effect));
            holder[exports.EFFECT_FIELD] = effect && id ? { ...effect.data, id } : null;
        }
        if (!Object.hasOwn(holder, exports.COLLECTIBLES_FIELD))
            return;
        const collectibles = holder[exports.COLLECTIBLES_FIELD];
        if (Array.isArray(collectibles)) {
            holder[exports.COLLECTIBLES_FIELD] = profile.flatMap((entry) => {
                const sku_id = localSku(profileRef(entry));
                return sku_id ? [{ ...entry.data, sku_id }] : [];
            });
            return;
        }
        if (!isObject(collectibles)) {
            holder[exports.COLLECTIBLES_FIELD] = null;
            return;
        }
        const sku_id = nameplate && localSku(nameplateRef(nameplate));
        const plate = nameplate?.data;
        holder[exports.COLLECTIBLES_FIELD] = {
            nameplate: plate && sku_id ? { ...plate, sku_id, asset: sku_id === plate.sku_id ? plate.asset : (0, exports.customNameplateAsset)(sku_id) } : null,
        };
    });
    return value;
}
const skuSlots = (value) => collectibleHolders(value).flatMap((holder) => {
    const decoration = holder[exports.DECORATION_FIELD];
    const effect = holder[exports.EFFECT_FIELD];
    const collectibles = holder[exports.COLLECTIBLES_FIELD];
    const slots = [];
    if (isObject(decoration))
        slots.push([decoration, "sku_id"]);
    if (isObject(effect))
        slots.push([effect, "id"]);
    if (isObject(collectibles) && isObject(collectibles.nameplate))
        slots.push([collectibles.nameplate, "sku_id"]);
    if (Array.isArray(collectibles))
        for (const entry of collectibles)
            if (isObject(entry))
                slots.push([entry, "sku_id"]);
    return slots.filter(([slot, key]) => typeof slot[key] === "string" && SKU.test(slot[key]));
});
const collectibleSkus = (value) => new Set(skuSlots(value).map(([slot, key]) => slot[key]));
exports.collectibleSkus = collectibleSkus;
function canonicalizeDecorations(value, canonical, own) {
    for (const [slot, key] of skuSlots(value)) {
        const local = slot[key];
        const origin = canonical.get(local);
        const parsed = (0, Protocol_1.parseCanonicalId)(origin);
        if (!parsed || parsed.instance === own)
            continue;
        slot[key] = origin;
        if (slot.asset === (0, exports.customNameplateAsset)(local))
            slot.asset = (0, exports.customNameplateAsset)(parsed.id);
    }
    return value;
}
const EFFECT_ART = /^\/media\/v1\/collectibles-shop\/(\d{1,20})\/(effect|thumbnail|reduced|static|animated)$/;
const CONTENT_ASSET = /^\/(?:content-assets|assets\/content)\/([0-9a-f]{32,64}(?:\.[a-z0-9]{2,6})?)$/i;
const ART_VERSION = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_EFFECT_LAYERS = 16;
const localEffectArt = (value, remoteSku, localSku, cdnBase) => {
    if (typeof value !== "string" || value.length > 2048 || !URL.canParse(value))
        return null;
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:")
        return null;
    const cdn = cdnBase.replace(/\/+$/, "");
    const custom = EFFECT_ART.exec(url.pathname);
    if (custom) {
        if (custom[1] !== remoteSku)
            return null;
        const version = url.searchParams.get("v");
        return `${cdn}/media/v1/collectibles-shop/${localSku}/${custom[2]}${version && ART_VERSION.test(version) ? `?v=${version}` : ""}`;
    }
    const content = CONTENT_ASSET.exec(url.pathname);
    return content ? `${cdn}/content-assets/${content[1]}` : null;
};
exports.localEffectArt = localEffectArt;
const boundedInt = (value, min, max, fallback) => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;
const boundedText = (value, max) => (typeof value === "string" ? value.slice(0, max) : null);
const readRemoteProfileEffectItem = (raw, remoteSku, localSku, cdnBase) => {
    if (!isObject(raw) || !isObject(raw.item) || raw.item.type !== exports.RemoteCollectibleType.PROFILE_EFFECT || !SKU.test(localSku))
        return null;
    const { item } = raw;
    const art = (value) => (0, exports.localEffectArt)(value, remoteSku, localSku, cdnBase);
    const effects = (Array.isArray(item.effects) ? item.effects.slice(0, MAX_EFFECT_LAYERS) : []).flatMap((layer) => {
        if (!isObject(layer))
            return [];
        const src = art(layer.src);
        if (!src)
            return [];
        const position = isObject(layer.position) ? layer.position : {};
        return [
            {
                src,
                loop: layer.loop === true,
                height: boundedInt(layer.height, 1, 4096, 880),
                width: boundedInt(layer.width, 1, 4096, 450),
                duration: boundedInt(layer.duration, 0, 600_000, 3000),
                start: boundedInt(layer.start, 0, 600_000, 0),
                loopDelay: boundedInt(layer.loopDelay, 0, 600_000, 0),
                position: { x: boundedInt(position.x, -4096, 4096, 0), y: boundedInt(position.y, -4096, 4096, 0) },
                zIndex: boundedInt(layer.zIndex, 0, 10_000, 100),
                randomizedSources: [],
            },
        ];
    });
    if (!effects.length)
        return null;
    const title = boundedText(item.title, 100) || boundedText(raw.name, 100) || "Profile effect";
    const thumbnail = art(item.thumbnailPreviewSrc) ?? effects[0].src;
    const staticFrame = art(item.staticFrameSrc);
    return {
        type: exports.RemoteCollectibleType.PROFILE_EFFECT,
        id: localSku,
        sku_id: localSku,
        title,
        description: boundedText(item.description, 300) ?? "",
        accessibilityLabel: boundedText(item.accessibilityLabel, 300) || title,
        animationType: boundedInt(item.animationType, 0, 16, 2),
        thumbnailPreviewSrc: thumbnail,
        reducedMotionSrc: art(item.reducedMotionSrc) ?? thumbnail,
        ...(staticFrame && { staticFrameSrc: staticFrame }),
        effects,
    };
};
exports.readRemoteProfileEffectItem = readRemoteProfileEffectItem;
const readRemoteDecorationItem = (raw, localSku) => {
    if (!isObject(raw) || !isObject(raw.item) || raw.item.type !== exports.RemoteCollectibleType.AVATAR_DECORATION || !SKU.test(localSku))
        return null;
    const { asset, label } = raw.item;
    if (typeof asset !== "string" || !exports.DECORATION_ASSET.test(asset))
        return null;
    return {
        type: exports.RemoteCollectibleType.AVATAR_DECORATION,
        sku_id: localSku,
        asset,
        label: boundedText(label, 300) || boundedText(raw.name, 100) || "Avatar decoration",
    };
};
exports.readRemoteDecorationItem = readRemoteDecorationItem;
//# sourceMappingURL=Decorations.js.map