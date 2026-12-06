"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasUnsafePathSegment = exports.safeMediaType = exports.CDN_CONTENT_SECURITY_POLICY = void 0;
exports.cdnResponseSafety = cdnResponseSafety;
exports.CDN_CONTENT_SECURITY_POLICY = "sandbox; default-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'unsafe-inline'; frame-ancestors 'none'";
const INLINE_MEDIA_TYPE = /^(image\/(png|jpeg|gif|webp|avif|apng|bmp|x-icon|vnd\.microsoft\.icon)|video\/[\w.+-]+|audio\/[\w.+-]+|application\/json|application\/pdf|font\/[\w.+-]+|text\/plain)(;|$)/i;
const safeMediaType = (mime) => (mime && INLINE_MEDIA_TYPE.test(mime) ? mime : "application/octet-stream");
exports.safeMediaType = safeMediaType;
const hasUnsafePathSegment = (path) => path.split("/").some((segment) => {
    let decoded;
    try {
        decoded = decodeURIComponent(segment);
    }
    catch {
        return true;
    }
    return decoded === "." || decoded === ".." || /[/\\\0]/.test(decoded);
});
exports.hasUnsafePathSegment = hasUnsafePathSegment;
function cdnResponseSafety(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", exports.CDN_CONTENT_SECURITY_POLICY);
    if ((0, exports.hasUnsafePathSegment)(req.originalUrl.split("?")[0]))
        return res.status(404).send("not found");
    next();
}
//# sourceMappingURL=responseSafety.js.map