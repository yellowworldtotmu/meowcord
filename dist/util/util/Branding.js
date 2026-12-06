"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultAvatarSvg = exports.appManifest = exports.emailImageUrls = exports.emailImagePng = exports.emailImageSource = exports.appIconUrl = exports.appIconPng = exports.wordmarkSvg = exports.instanceIconDataUri = exports.sendBrandImage = exports.brandPage = exports.instanceIconTile = exports.brandImageUrls = exports.helpUrl = exports.instanceName = exports.instanceLogo = exports.instanceIcon = exports.resolveBrandImage = exports.DEFAULT_ICON_FILE = exports.DEFAULT_FAVICON_FILE = exports.qrLogoSvg = exports.placeholderAvatarSvg = exports.INSTANCE_WHISKERS_PATH = exports.INSTANCE_ICON_PATH = exports.BRAND_COLOR = exports.APP_THEME_COLOR = void 0;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const Config_1 = require("./Config");
const Constants_1 = require("./Constants");
const DefaultAvatars_1 = require("./DefaultAvatars");
const BrandAssetCache_1 = require("./BrandAssetCache");
const BrandAssetRequest_1 = require("./BrandAssetRequest");
const ClientConfiguration_1 = require("../config/types/ClientConfiguration");
const BrandMarkup_1 = require("./BrandMarkup");
var BrandMarkup_2 = require("./BrandMarkup");
Object.defineProperty(exports, "APP_THEME_COLOR", { enumerable: true, get: function () { return BrandMarkup_2.APP_THEME_COLOR; } });
Object.defineProperty(exports, "BRAND_COLOR", { enumerable: true, get: function () { return BrandMarkup_2.BRAND_COLOR; } });
Object.defineProperty(exports, "INSTANCE_ICON_PATH", { enumerable: true, get: function () { return BrandMarkup_2.INSTANCE_ICON_PATH; } });
Object.defineProperty(exports, "INSTANCE_WHISKERS_PATH", { enumerable: true, get: function () { return BrandMarkup_2.INSTANCE_WHISKERS_PATH; } });
Object.defineProperty(exports, "placeholderAvatarSvg", { enumerable: true, get: function () { return BrandMarkup_2.placeholderAvatarSvg; } });
Object.defineProperty(exports, "qrLogoSvg", { enumerable: true, get: function () { return BrandMarkup_2.qrLogoSvg; } });
exports.DEFAULT_FAVICON_FILE = node_path_1.default.join(Constants_1.ASSETS_FOLDER, "public", "branding", "favicon.svg");
exports.DEFAULT_ICON_FILE = node_path_1.default.join(Constants_1.ASSETS_FOLDER, "icon.png");
const resolveBrandImage = (value) => {
    const trimmed = value?.trim();
    if (!trimmed)
        return null;
    if (/^https?:\/\//i.test(trimmed))
        return { url: trimmed };
    const file = node_path_1.default.resolve(Constants_1.ASSETS_FOLDER, "..", trimmed);
    return node_fs_1.default.statSync(file, { throwIfNoEntry: false })?.isFile() ? { file } : null;
};
exports.resolveBrandImage = resolveBrandImage;
const instanceIcon = () => (0, exports.resolveBrandImage)(Config_1.Config.get().client.icon) ?? (0, exports.resolveBrandImage)(Config_1.Config.get().general.image);
exports.instanceIcon = instanceIcon;
const instanceLogo = () => (0, exports.resolveBrandImage)(Config_1.Config.get().client.logo);
exports.instanceLogo = instanceLogo;
const instanceName = () => Config_1.Config.get().client.instanceName || Config_1.Config.get().general.instanceName || ClientConfiguration_1.DEFAULT_INSTANCE_NAME;
exports.instanceName = instanceName;
const helpUrl = () => {
    const url = Config_1.Config.get().client.helpUrl?.trim();
    return url && /^https?:\/\//i.test(url) ? url : null;
};
exports.helpUrl = helpUrl;
const fileVersion = (file) => {
    const stat = node_fs_1.default.statSync(file, { throwIfNoEntry: false, bigint: true });
    return stat?.isFile() ? `${file}:${stat.dev}:${stat.ino}:${stat.mtimeNs}:${stat.ctimeNs}:${stat.size}` : null;
};
const version = (image) => (0, node_crypto_1.createHash)("sha1")
    .update("file" in image ? (fileVersion(image.file) ?? JSON.stringify(image)) : JSON.stringify(image))
    .digest("hex")
    .slice(0, 8);
const brandImageUrls = () => {
    const icon = (0, exports.instanceIcon)();
    const logo = (0, exports.instanceLogo)();
    return {
        icon: icon ? `/static/logo.png?v=${version(icon)}` : null,
        logo: logo ? `/static/wordmark?v=${version(logo)}` : null,
    };
};
exports.brandImageUrls = brandImageUrls;
const instanceIconTile = () => (0, BrandMarkup_1.iconTileMarkup)((0, exports.brandImageUrls)().icon);
exports.instanceIconTile = instanceIconTile;
const brandPage = (html) => (0, BrandMarkup_1.brandPageMarkup)(html, (0, exports.instanceName)(), (0, exports.brandImageUrls)().icon);
exports.brandPage = brandPage;
const sendBrandImage = (res, image, cacheControl = "public, max-age=21600") => {
    res.set("Cache-Control", cacheControl);
    if ("url" in image)
        return res.redirect(302, image.url);
    return res.sendFile(image.file, { cacheControl: false, dotfiles: "allow" });
};
exports.sendBrandImage = sendBrandImage;
const iconDataUris = new BrandAssetCache_1.BrandAssetCache();
const MIME_TYPES = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
};
const fetchDataUri = async (url) => {
    const asset = await (0, BrandAssetRequest_1.fetchBrandAsset)(url, true);
    return asset ? `data:${asset.type};base64,${asset.data.toString("base64")}` : null;
};
const instanceIconDataUri = async () => {
    const icon = (0, exports.instanceIcon)();
    if (!icon)
        return null;
    if ("file" in icon) {
        const fingerprint = fileVersion(icon.file);
        if (!fingerprint)
            return null;
        return iconDataUris.get(`file:${fingerprint}`, async () => {
            const data = await (0, BrandAssetRequest_1.readBrandAssetFile)(icon.file);
            return data ? `data:${MIME_TYPES[node_path_1.default.extname(icon.file).toLowerCase()] ?? "image/png"};base64,${data.toString("base64")}` : null;
        });
    }
    return iconDataUris.get(`url:${icon.url}`, () => fetchDataUri(icon.url));
};
exports.instanceIconDataUri = instanceIconDataUri;
const wordmarkSvg = (box, iconUri = null) => (0, BrandMarkup_1.wordmarkMarkup)((0, exports.instanceName)(), box, iconUri);
exports.wordmarkSvg = wordmarkSvg;
const appIcons = new BrandAssetCache_1.BrandAssetCache();
const renderAppIcon = async (image, size) => {
    const { Jimp } = await import("jimp");
    const source = "file" in image ? await (0, BrandAssetRequest_1.readBrandAssetFile)(image.file) : (await (0, BrandAssetRequest_1.fetchBrandAsset)(image.url))?.data;
    if (!source || !(0, BrandAssetRequest_1.withinBrandImageLimits)(source))
        return null;
    const icon = await Jimp.read(source);
    if ("file" in image && image.file === exports.DEFAULT_ICON_FILE)
        return icon.resize({ w: size, h: size }).getBuffer("image/png");
    const inner = Math.round(size * 0.62);
    icon.scaleToFit({ w: inner, h: inner });
    const canvas = new Jimp({
        width: size,
        height: size,
        color: parseInt(`${BrandMarkup_1.APP_THEME_COLOR.slice(1)}ff`, 16),
    });
    canvas.composite(icon, Math.round((size - icon.bitmap.width) / 2), Math.round((size - icon.bitmap.height) / 2));
    return canvas.getBuffer("image/png");
};
const appIconPng = (size) => {
    if (![180, 192, 512].includes(size))
        return Promise.resolve(null);
    const image = (0, exports.instanceIcon)() ?? { file: exports.DEFAULT_ICON_FILE };
    const key = `${version(image)}:${size}`;
    return appIcons.get(key, () => renderAppIcon(image, size)).then((png) => png ?? appIcons.get(`default:${size}`, () => renderAppIcon({ file: exports.DEFAULT_ICON_FILE }, size)));
};
exports.appIconPng = appIconPng;
const appIconUrl = (size) => `/assets/pwa/icon-${size}.png?v=${version((0, exports.instanceIcon)() ?? { file: exports.DEFAULT_ICON_FILE })}`;
exports.appIconUrl = appIconUrl;
const EMAIL_IMAGE_SIDES = { icon: 144, wordmark: 800 };
const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
const emailImages = new BrandAssetCache_1.BrandAssetCache();
const emailImageSource = (kind) => (kind === "icon" ? ((0, exports.instanceIcon)() ?? { file: exports.DEFAULT_ICON_FILE }) : (0, exports.instanceLogo)());
exports.emailImageSource = emailImageSource;
const renderEmailPng = async (image, side) => {
    const source = "file" in image ? await (0, BrandAssetRequest_1.readBrandAssetFile)(image.file) : (await (0, BrandAssetRequest_1.fetchBrandAsset)(image.url))?.data;
    if (!source)
        return null;
    if (source.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE))
        return source;
    const sharp = (await import("sharp")).default;
    const input = { limitInputPixels: 16777216, animated: false };
    const { format } = await sharp(source, input).metadata();
    return sharp(source, input)
        .resize({ width: side, height: side, fit: "inside", withoutEnlargement: format !== "svg" })
        .png()
        .timeout({ seconds: 5 })
        .toBuffer();
};
const emailImagePng = (kind) => {
    const image = (0, exports.emailImageSource)(kind);
    return image ? emailImages.get(`${kind}:${version(image)}`, () => renderEmailPng(image, EMAIL_IMAGE_SIDES[kind])) : Promise.resolve(null);
};
exports.emailImagePng = emailImagePng;
const emailImageUrls = () => {
    const logo = (0, exports.instanceLogo)();
    return {
        icon: `/static/email/icon.png?v=${version((0, exports.instanceIcon)() ?? { file: exports.DEFAULT_ICON_FILE })}`,
        logo: logo ? `/static/email/wordmark.png?v=${version(logo)}` : null,
    };
};
exports.emailImageUrls = emailImageUrls;
const appManifest = () => {
    const name = (0, exports.instanceName)();
    return {
        id: "/app",
        name,
        short_name: name,
        start_url: "/app",
        scope: "/",
        display: "standalone",
        background_color: BrandMarkup_1.APP_THEME_COLOR,
        theme_color: BrandMarkup_1.APP_THEME_COLOR,
        icons: [192, 512].flatMap((size) => ["any", "maskable"].map((purpose) => ({
            src: (0, exports.appIconUrl)(size),
            sizes: `${size}x${size}`,
            type: "image/png",
            purpose,
        }))),
    };
};
exports.appManifest = appManifest;
const defaultAvatarSvg = (index) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="${DefaultAvatars_1.DEFAULT_AVATAR_COLORS[index % DefaultAvatars_1.DEFAULT_AVATAR_COLORS.length]}"/><g fill="#fff" transform="translate(53 54) scale(6.25)"><path fill-rule="evenodd" d="${BrandMarkup_1.INSTANCE_ICON_PATH}"/><path d="${BrandMarkup_1.INSTANCE_WHISKERS_PATH}"/></g></svg>`;
exports.defaultAvatarSvg = defaultAvatarSvg;
//# sourceMappingURL=Branding.js.map