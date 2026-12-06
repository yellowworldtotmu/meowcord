"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isLocalMediaUrl = exports.corsProxyUrl = exports.guessMediaType = exports.isEmbedPlayerUrl = exports.videoFrameUrl = exports.externalProxyUrl = exports.externalProxyPath = exports.verifyExternalPath = void 0;
exports.proxyComponentsMedia = proxyComponentsMedia;
exports.proxyEmbedMedia = proxyEmbedMedia;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const Config_1 = require("./Config");
const schemas_1 = require("@spacebar/schemas");
const signExternalPath = (path) => node_crypto_1.default.createHmac("sha1", Config_1.Config.get().security.requestSignature).update(path).digest("base64url");
const verifyExternalPath = (hash, path) => {
    const expected = signExternalPath(path);
    return hash.length === expected.length && node_crypto_1.default.timingSafeEqual(Buffer.from(hash), Buffer.from(expected));
};
exports.verifyExternalPath = verifyExternalPath;
const externalProxyPath = (url) => {
    const path = `${url.search ? `${encodeURIComponent(url.search)}/` : ""}${url.protocol.replace(":", "")}/${url.host}${url.pathname}`;
    return `/external/${signExternalPath(path)}/${path}`;
};
exports.externalProxyPath = externalProxyPath;
const cdnBase = () => (Config_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "");
const externalProxyUrl = (url) => `${cdnBase()}${(0, exports.externalProxyPath)(url)}`;
exports.externalProxyUrl = externalProxyUrl;
const videoFrameUrl = (url) => `${(0, exports.externalProxyUrl)(url)}?format=jpeg`;
exports.videoFrameUrl = videoFrameUrl;
const embedPlayers = [
    [/^(?:www\.)?youtube(?:-nocookie)?\.com$/, /^\/embed\/[\w-]{11}$/],
    [/^player\.vimeo\.com$/, /^\/video\/\d+$/],
    [/^(?:www\.)?dailymotion\.com$/, /^\/embed\/video\/\w+$/],
];
const isEmbedPlayerUrl = (url) => {
    if (!url || !URL.canParse(url))
        return false;
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password && embedPlayers.some(([host, path]) => host.test(parsed.hostname) && path.test(parsed.pathname));
};
exports.isEmbedPlayerUrl = isEmbedPlayerUrl;
const mediaTypes = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    avif: "image/avif",
    mp4: "video/mp4",
    m4v: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
};
const guessMediaType = (url) => {
    if (!url || !URL.canParse(url))
        return undefined;
    const extension = new URL(url).pathname.split(".").at(-1)?.toLowerCase();
    return extension ? mediaTypes[extension] : undefined;
};
exports.guessMediaType = guessMediaType;
const corsProxyUrl = (url) => {
    if (url.protocol !== "http:" && url.protocol !== "https:")
        throw new Error("Unsupported media protocol");
    if (url.username || url.password)
        throw new Error("Media URL credentials are not allowed");
    if (url.origin === "https://cors.estrogen.delivery")
        return url.href;
    const target = new URL(url);
    target.hash = "";
    return `https://cors.estrogen.delivery/?url=${encodeURIComponent(target.href)}`;
};
exports.corsProxyUrl = corsProxyUrl;
const isLocalMediaUrl = (url) => {
    if (url.startsWith("/") && !url.startsWith("//"))
        return true;
    const base = cdnBase();
    if (!base || !URL.canParse(base) || !URL.canParse(url))
        return false;
    return new URL(url).origin === new URL(base).origin;
};
exports.isLocalMediaUrl = isLocalMediaUrl;
const isOwnVideoFrame = (url, current) => {
    if (!URL.canParse(url) || !/^https?:$/.test(new URL(url).protocol))
        return false;
    return current === (0, exports.videoFrameUrl)(new URL(url));
};
const proxied = (url, current) => {
    if (current && (0, exports.isLocalMediaUrl)(current) && (!url || (0, exports.isLocalMediaUrl)(url) || isOwnVideoFrame(url, current)))
        return current;
    if (!url || (0, exports.isLocalMediaUrl)(url))
        return url ?? current;
    if (!URL.canParse(url))
        return undefined;
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
        return undefined;
    if (parsed.username || parsed.password)
        return undefined;
    return (0, exports.corsProxyUrl)(parsed);
};
function proxyComponentsMedia(components) {
    const normalize = (media) => {
        const content_type = media.content_type ?? (0, exports.guessMediaType)(media.url);
        const remoteVideo = content_type?.startsWith("video/") && !(0, exports.isLocalMediaUrl)(media.url) && URL.canParse(media.url) && /^https?:$/.test(new URL(media.url).protocol);
        const url = remoteVideo ? (0, exports.externalProxyUrl)(new URL(media.url)) : proxied(media.url, media.proxy_url);
        return { ...media, url: url ?? "", proxy_url: url, ...(content_type && { content_type }) };
    };
    return components.map((component) => {
        if (component.type === schemas_1.MessageComponentType.Container)
            return {
                ...component,
                components: proxyComponentsMedia(component.components),
            };
        if (component.type === schemas_1.MessageComponentType.Section && component.accessory.type === schemas_1.MessageComponentType.Thumbnail)
            return {
                ...component,
                accessory: { ...component.accessory, media: normalize(component.accessory.media) },
            };
        if (component.type === schemas_1.MessageComponentType.MediaGallery)
            return {
                ...component,
                items: component.items.map((item) => ({ ...item, media: normalize(item.media) })),
            };
        if (component.type === schemas_1.MessageComponentType.File)
            return { ...component, file: normalize(component.file) };
        return component;
    });
}
function proxyEmbedMedia(embed) {
    const out = { ...embed };
    for (const key of ["image", "thumbnail", "video"]) {
        const media = embed[key];
        if (key === "video" && media && (0, exports.isEmbedPlayerUrl)(media.url))
            out.video = { url: media.url, width: media.width, height: media.height };
        else if (media?.url)
            out[key] = {
                ...media,
                url: proxied(media.url, media.proxy_url),
                proxy_url: proxied(media.url, media.proxy_url),
            };
    }
    const { video } = embed;
    if (embed.type !== schemas_1.EmbedType.rich && !embed.thumbnail && video?.url && video.proxy_url && !(0, exports.isEmbedPlayerUrl)(video.url) && URL.canParse(video.url)) {
        const frame = (0, exports.videoFrameUrl)(new URL(video.url));
        out.thumbnail = { url: frame, proxy_url: frame, width: video.width, height: video.height, content_type: "image/jpeg" };
    }
    if (embed.author?.icon_url)
        out.author = {
            ...embed.author,
            icon_url: proxied(embed.author.icon_url, embed.author.proxy_icon_url),
            proxy_icon_url: proxied(embed.author.icon_url, embed.author.proxy_icon_url),
        };
    if (embed.footer?.icon_url)
        out.footer = {
            ...embed.footer,
            icon_url: proxied(embed.footer.icon_url, embed.footer.proxy_icon_url),
            proxy_icon_url: proxied(embed.footer.icon_url, embed.footer.proxy_icon_url),
        };
    return out;
}
//# sourceMappingURL=MediaProxy.js.map