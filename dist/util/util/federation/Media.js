"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WindowLimiter = exports.ByteLru = exports.parseByteRange = exports.parseFederationMediaPath = exports.rewriteMediaUrls = exports.rewriteMediaUrl = exports.federationMediaUrl = exports.federatedMediaType = exports.filterMediaQuery = exports.isFederatedUploadPath = exports.federatedMediaMaxBytes = exports.federatedMediaKind = exports.COLLECTIBLE_ART_SLOTS = exports.FEDERATION_UPLOAD_PREFIX = exports.FEDERATION_MEDIA_PREFIX = void 0;
const Decorations_1 = require("./Decorations");
exports.FEDERATION_MEDIA_PREFIX = "/federation-media";
exports.FEDERATION_UPLOAD_PREFIX = "/federation-upload";
exports.COLLECTIBLE_ART_SLOTS = ["animated", "static", "video", "effect", "thumbnail", "reduced"];
const ID = "\\d{1,20}";
const HASH = "(?:a_)?[A-Za-z0-9_-]{1,64}(?:\\.[A-Za-z0-9]{2,5})?";
const ID_FILE = `${ID}(?:\\.[A-Za-z0-9]{2,6})?`;
const FILE = "[A-Za-z0-9._~!$&'()*+,;=:@%-]{1,1024}";
const MEDIA_PATHS = [
    ["attachment", new RegExp(`^/attachments/${ID}/${ID}/${FILE}$`)],
    ["image", new RegExp(`^/(?:avatars|banners|icons|channel-icons|splashes|discovery-splashes|role-icons)/${ID}/${HASH}$`)],
    ["image", new RegExp(`^/emojis/${ID_FILE}$`)],
    ["sticker", new RegExp(`^/stickers/${ID_FILE}$`)],
    ["image", new RegExp(`^/guilds/${ID}/users/${ID}/(?:avatars|banners)/${HASH}$`)],
    ["image", new RegExp(`^/avatar-decoration-presets/${HASH}$`)],
    ["collectible", new RegExp(`^/media/v1/collectibles-shop/${ID}/(?:${exports.COLLECTIBLE_ART_SLOTS.join("|")})$`)],
    ["image", /^\/badge-icons\/[A-Za-z0-9_-]{1,64}\.png$/],
    ["external", /^\/external\/[A-Za-z0-9_-]{27}\/(?:%3F[A-Za-z0-9._~!$&'()*+,;=:@%-]{1,2048}\/)?https?\/[A-Za-z0-9.:[\]-]{1,260}(?:\/[A-Za-z0-9._~!$&'()*+,;=:@%-]*){0,64}$/],
];
const UPLOAD_PATH = new RegExp(`^/attachments/${ID}/CLOUD_${ID}_[A-Za-z0-9]{1,256}/[A-Za-z0-9_-]{1,64}/${FILE}$`);
const QUERY_KEYS = new Set(["size", "format", "quality", "passthrough", "animated", "keep_aspect_ratio", "width", "height", "ex", "is", "hm"]);
const safeSegments = (pathname) => {
    if (pathname.length > 4096 || /\\|%00|%5c|\/\//i.test(pathname))
        return false;
    return pathname
        .split("/")
        .slice(1)
        .every((segment) => {
        let decoded;
        try {
            decoded = decodeURIComponent(segment);
        }
        catch {
            return false;
        }
        return decoded !== "." && decoded !== ".." && !decoded.includes("/..") && !decoded.includes("../");
    });
};
const federatedMediaKind = (pathname) => {
    if (typeof pathname !== "string" || !pathname.startsWith("/") || !safeSegments(pathname))
        return null;
    const kind = MEDIA_PATHS.find(([, pattern]) => pattern.test(pathname))?.[0] ?? null;
    return kind !== "external" && /%2f/i.test(pathname) ? null : kind;
};
exports.federatedMediaKind = federatedMediaKind;
const federatedMediaMaxBytes = (pathname, limit) => /^\/(?:avatar-decoration-presets|media\/v1\/collectibles-shop)\//.test(pathname) ? Math.min(limit, Decorations_1.DECORATION_ART_MAX_BYTES) : limit;
exports.federatedMediaMaxBytes = federatedMediaMaxBytes;
const isFederatedUploadPath = (pathname) => typeof pathname === "string" && safeSegments(pathname) && !/%2f/i.test(pathname) && UPLOAD_PATH.test(pathname);
exports.isFederatedUploadPath = isFederatedUploadPath;
const filterMediaQuery = (search) => {
    const params = new URLSearchParams(search);
    const kept = new URLSearchParams();
    for (const [key, value] of params)
        if (QUERY_KEYS.has(key) && value.length <= 512 && /^[A-Za-z0-9._-]*$/.test(value) && !kept.has(key))
            kept.set(key, value);
    const text = kept.toString();
    return text ? `?${text}` : "";
};
exports.filterMediaQuery = filterMediaQuery;
const INLINE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
    "image/avif",
    "image/apng",
    "image/svg+xml",
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "audio/mpeg",
    "audio/ogg",
    "audio/wav",
    "audio/x-wav",
    "audio/webm",
    "audio/mp4",
    "audio/flac",
    "audio/aac",
]);
const federatedMediaType = (kind, type) => {
    const mime = (type ?? "").split(";")[0].trim().toLowerCase();
    if (kind === "collectible")
        return INLINE_TYPES.has(mime) && /^(?:image|video)\//.test(mime) ? mime : null;
    if (INLINE_TYPES.has(mime))
        return kind === "image" && !mime.startsWith("image/") ? null : mime;
    if (kind === "sticker" && mime === "application/json")
        return mime;
    if (kind !== "attachment")
        return null;
    if (mime.startsWith("text/") || mime === "application/json")
        return "text/plain; charset=utf-8";
    return "application/octet-stream";
};
exports.federatedMediaType = federatedMediaType;
const federationMediaUrl = (cdnBase, instance, pathname, search = "") => `${cdnBase.replace(/\/+$/, "")}${exports.FEDERATION_MEDIA_PREFIX}/${instance}${pathname}${(0, exports.filterMediaQuery)(search)}`;
exports.federationMediaUrl = federationMediaUrl;
const rewriteMediaUrl = (value, origins, cdnBase) => {
    if (!/^https?:\/\//i.test(value) || !URL.canParse(value))
        return value;
    const url = new URL(value);
    const instance = origins.get(url.origin);
    if (!instance || url.username || url.password || !(0, exports.federatedMediaKind)(url.pathname))
        return value;
    return (0, exports.federationMediaUrl)(cdnBase, instance, url.pathname, url.search);
};
exports.rewriteMediaUrl = rewriteMediaUrl;
const UNTOUCHED_KEYS = new Set(["content", "encrypted", "ciphertext"]);
const rewriteMediaUrls = (value, origins, cdnBase, depth = 0) => {
    if (!origins.size || depth > 32)
        return value;
    if (typeof value === "string")
        return (0, exports.rewriteMediaUrl)(value, origins, cdnBase);
    if (Array.isArray(value))
        return value.map((entry) => (0, exports.rewriteMediaUrls)(entry, origins, cdnBase, depth + 1));
    if (!value || typeof value !== "object" || Buffer.isBuffer(value) || value instanceof Date)
        return value;
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, UNTOUCHED_KEYS.has(key) ? entry : (0, exports.rewriteMediaUrls)(entry, origins, cdnBase, depth + 1)]));
};
exports.rewriteMediaUrls = rewriteMediaUrls;
const parseFederationMediaPath = (rest) => {
    const match = /^\/([^/]{1,260})(\/.*)$/.exec(rest);
    if (!match)
        return null;
    const [, instance, pathname] = match;
    const kind = (0, exports.federatedMediaKind)(pathname);
    return kind ? { instance: instance.toLowerCase(), pathname, kind } : null;
};
exports.parseFederationMediaPath = parseFederationMediaPath;
const parseByteRange = (header, size) => {
    if (!header)
        return null;
    const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
    if (!match || (!match[1] && !match[2]))
        return "invalid";
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size)
        return "invalid";
    return { start, end };
};
exports.parseByteRange = parseByteRange;
class ByteLru {
    maxBytes;
    entries = new Map();
    bytes = 0;
    constructor(maxBytes) {
        this.maxBytes = maxBytes;
    }
    get(key, now = Date.now()) {
        const entry = this.entries.get(key);
        if (!entry)
            return undefined;
        this.entries.delete(key);
        if (entry.expires <= now) {
            this.bytes -= entry.value.size;
            return undefined;
        }
        this.entries.set(key, entry);
        return entry.value;
    }
    set(key, value, ttlMs, now = Date.now()) {
        const limit = this.maxBytes();
        this.delete(key);
        if (value.size > limit / 4)
            return false;
        this.entries.set(key, { value, expires: now + ttlMs });
        this.bytes += value.size;
        this.trim(limit);
        return true;
    }
    delete(key) {
        const entry = this.entries.get(key);
        if (!entry)
            return;
        this.entries.delete(key);
        this.bytes -= entry.value.size;
    }
    trim(limit = this.maxBytes()) {
        for (const [key] of this.entries) {
            if (this.bytes <= limit)
                break;
            this.delete(key);
        }
    }
    get size() {
        return this.bytes;
    }
    get count() {
        return this.entries.size;
    }
}
exports.ByteLru = ByteLru;
class WindowLimiter {
    limit;
    windowMs;
    windows = new Map();
    constructor(limit, windowMs = 60_000) {
        this.limit = limit;
        this.windowMs = windowMs;
    }
    take(key, now = Date.now()) {
        const current = this.windows.get(key);
        if (!current || now - current.start >= this.windowMs) {
            if (this.windows.size >= 4096)
                this.windows.delete(this.windows.keys().next().value);
            this.windows.set(key, { start: now, count: 1 });
            return 1 <= this.limit();
        }
        current.count++;
        return current.count <= this.limit();
    }
    retryAfter(key, now = Date.now()) {
        const current = this.windows.get(key);
        return current ? Math.max(1, Math.ceil((current.start + this.windowMs - now) / 1000)) : 1;
    }
}
exports.WindowLimiter = WindowLimiter;
//# sourceMappingURL=Media.js.map