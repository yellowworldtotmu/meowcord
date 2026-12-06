"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openGraphTags = exports.instancePage = exports.instanceDescription = exports.requestOrigin = void 0;
const Config_1 = require("./Config");
const Branding_1 = require("./Branding");
const escapeAttribute = (text) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const requestOrigin = (req) => {
    const configured = Config_1.Config.get().api.endpointPublic;
    if (configured && URL.canParse(configured))
        return new URL(configured).origin;
    return `${req.protocol}://${req.get("host")}`;
};
exports.requestOrigin = requestOrigin;
const instanceDescription = () => Config_1.Config.get().general.instanceDescription?.trim() || "Chat, voice and encrypted DMs with your friends. Every feature is free.";
exports.instanceDescription = instanceDescription;
const instancePage = () => ({ title: (0, Branding_1.instanceName)(), description: (0, exports.instanceDescription)(), url: "/" });
exports.instancePage = instancePage;
const openGraphTags = (origin, { title, description, url, image, imageSize }) => {
    const imageUrl = new URL(image ?? (0, Branding_1.appIconUrl)(512), origin).href;
    const size = image ? imageSize : 512;
    const property = (name, content) => `<meta property="${name}" content="${escapeAttribute(content)}">`;
    const named = (name, content) => `<meta name="${name}" content="${escapeAttribute(content)}">`;
    return [
        property("og:type", "website"),
        property("og:site_name", (0, Branding_1.instanceName)()),
        property("og:title", title),
        property("og:description", description),
        property("og:url", new URL(url, origin).href),
        property("og:image", imageUrl),
        ...(size ? [property("og:image:width", String(size)), property("og:image:height", String(size))] : []),
        named("twitter:card", "summary"),
        named("twitter:title", title),
        named("twitter:description", description),
        named("twitter:image", imageUrl),
        `<link rel="alternate" type="application/json+oembed" href="${escapeAttribute(new URL(`/api/v9/oembed?url=${encodeURIComponent(new URL(url, origin).href)}`, origin).href)}">`,
    ].join("\n    ");
};
exports.openGraphTags = openGraphTags;
//# sourceMappingURL=OpenGraph.js.map