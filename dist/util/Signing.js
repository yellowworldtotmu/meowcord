"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasValidSignature = exports.isRequestSignature = exports.isExpired = exports.getUrlSignature = exports.UrlSignResult = exports.UrlSignatureData = exports.NewUrlSignatureData = exports.NewUrlUserSignatureData = void 0;
const tslib_1 = require("tslib");
const util_1 = require("@spacebar/util");
const node_crypto_1 = require("node:crypto");
const ms_1 = tslib_1.__importDefault(require("ms"));
const node_util_1 = require("node:util");
const ConsoleUtils_1 = require("./util/ConsoleUtils");
const ColorUtils_1 = require("./util/ColorUtils");
class NewUrlUserSignatureData {
    ip;
    userAgent;
    constructor(data) {
        this.ip = data.ip;
        this.userAgent = data.userAgent;
    }
}
exports.NewUrlUserSignatureData = NewUrlUserSignatureData;
class NewUrlSignatureData extends NewUrlUserSignatureData {
    path;
    url;
    constructor(data) {
        super(data);
        this.path = data.path;
        this.url = data.url;
        if (!this.path && !this.url) {
            throw new Error("Either path or url must be provided for URL signing");
        }
        if (this.path && this.url) {
            if (process.env["LOG_CDN_SIGNATURES"])
                console.warn("[Signing] Both path and url are provided, using path for signing", this, new Error().stack);
        }
        if (this.url) {
            try {
                const parsedUrl = new URL(this.url);
                this.path = parsedUrl.pathname;
            }
            catch (e) {
                throw new Error("Invalid URL provided for signing: " + this.url);
            }
        }
    }
}
exports.NewUrlSignatureData = NewUrlSignatureData;
class UrlSignatureData extends NewUrlSignatureData {
    issuedAt;
    expiresAt;
    constructor(data) {
        super(data);
        this.issuedAt = data.issuedAt;
        this.expiresAt = data.expiresAt;
    }
}
exports.UrlSignatureData = UrlSignatureData;
class UrlSignResult {
    path;
    hash;
    issuedAt;
    expiresAt;
    constructor(data) {
        for (const key in data) {
            // @ts-expect-error TS7053 - We dont care about string indexing a class
            this[key] = data[key];
        }
    }
    applyToUrl(url) {
        if (typeof url === "string") {
            url = new URL(url);
        }
        url.searchParams.set("ex", this.expiresAt);
        url.searchParams.set("is", this.issuedAt);
        url.searchParams.set("hm", this.hash);
        return url;
    }
    static fromUrl(url) {
        if (typeof url === "string") {
            if (process.env["LOG_CDN_SIGNATURES"])
                console.debug("[Signing] Parsing URL from string:", url);
            url = new URL(url);
        }
        if (process.env["LOG_CDN_SIGNATURES"])
            console.debug("[Signing] Parsing URL from URL object:", url.toString());
        const ex = url.searchParams.get("ex");
        const is = url.searchParams.get("is");
        const hm = url.searchParams.get("hm");
        if (!ex || !is || !hm) {
            throw new Error("Invalid URL signature parameters");
        }
        return new UrlSignResult({
            path: url.pathname,
            issuedAt: is,
            expiresAt: ex,
            hash: hm,
        });
    }
}
exports.UrlSignResult = UrlSignResult;
const getUrlSignature = (data) => {
    const { cdnSignatureDuration } = util_1.Config.get().security;
    // calculate the expiration time
    const now = Date.now();
    const issuedAt = now.toString(16);
    const expiresAt = (now + (0, ms_1.default)(cdnSignatureDuration)).toString(16);
    // hash the url with the cdnSignatureKey
    return calculateHash(new UrlSignatureData({
        ...data,
        issuedAt,
        expiresAt,
    }));
};
exports.getUrlSignature = getUrlSignature;
function calculateHash(request) {
    const { cdnSignatureKey } = util_1.Config.get().security;
    const newData = (0, node_crypto_1.createHmac)("sha256", cdnSignatureKey);
    const data = (0, node_crypto_1.createHmac)("sha256", cdnSignatureKey)
        .update(request.path)
        .update(request.issuedAt)
        .update(request.expiresAt);
    let ipData = new Int8Array();
    if (util_1.Config.get().security.cdnSignatureIncludeIp) {
        if (!request.ip)
            console.log("[Signing] CDN Signature IP is enabled but we couldn't find the IP field in the request. This may cause issues with signature validation. Please report this to the Spacebar team!");
        else {
            if (process.env["LOG_CDN_SIGNATURES"])
                console.log("[Signing] CDN Signature IP is enabled, adding IP to hash:", request.ip);
            data.update(request.ip);
            ipData = new Int8Array(new TextEncoder().encode(request.ip));
        }
    }
    let userAgentData = new Int8Array();
    if (util_1.Config.get().security.cdnSignatureIncludeUserAgent) {
        if (request.userAgent) {
            if (process.env["LOG_CDN_SIGNATURES"])
                console.log("[Signing] CDN Signature User-Agent is enabled, adding User-Agent to hash:", request.userAgent);
            data.update(request.userAgent);
            userAgentData = new Int8Array(new TextEncoder().encode(request.userAgent));
        }
    }
    const rawData = new Int8Array([
        ...new TextEncoder().encode(request.path),
        ...new TextEncoder().encode(request.issuedAt),
        ...new TextEncoder().encode(request.expiresAt),
        ...ipData,
        ...userAgentData,
    ]);
    if (process.env["LOG_CDN_SIGNATURES"]) {
        console.log("[Signing] Signature data for ", request.path);
        hexdump(rawData);
    }
    newData.update(rawData);
    const hash = data.digest("hex");
    const newHash = newData.digest("hex");
    if (process.env["LOG_CDN_SIGNATURES"]) {
        console.log(hash);
        console.log(newHash);
    }
    const result = new UrlSignResult({
        path: request.path,
        issuedAt: request.issuedAt,
        expiresAt: request.expiresAt,
        hash,
    });
    if (process.env["LOG_CDN_SIGNATURES"])
        console.log("[Signing]", {
            path: request.path,
            validity: request.issuedAt + " .. " + request.expiresAt,
            ua: util_1.Config.get().security.cdnSignatureIncludeUserAgent ? request.userAgent : "[disabled]",
            ip: util_1.Config.get().security.cdnSignatureIncludeIp ? request.ip : "[disabled]",
        }, "->", result);
    return result;
}
const isExpired = (data) => {
    if (!/^[0-9a-f]+$/.test(data.issuedAt) || !/^[0-9a-f]+$/.test(data.expiresAt) || data.issuedAt.length !== data.expiresAt.length)
        return true;
    // convert issued at
    const issuedAt = parseInt(data.issuedAt, 16);
    const expiresAt = parseInt(data.expiresAt, 16);
    if (Number.isNaN(issuedAt) || Number.isNaN(expiresAt)) {
        if (process.env["LOG_CDN_SIGNATURES"])
            console.debug("[Signing] Invalid timestamps in query");
        return true;
    }
    const currentTime = Date.now();
    const isExpired = expiresAt < currentTime;
    if (isExpired) {
        if (process.env["LOG_CDN_SIGNATURES"])
            console.debug("[Signing] Signature expired");
        return true;
    }
    const isValidIssuedAt = issuedAt <= currentTime;
    if (!isValidIssuedAt) {
        if (process.env["LOG_CDN_SIGNATURES"])
            console.debug("[Signing] Signature issued in the future");
        return true;
    }
    return false;
};
exports.isExpired = isExpired;
const isRequestSignature = (value) => {
    const expected = util_1.Config.get().security.requestSignature;
    if (typeof value !== "string" || !expected)
        return false;
    const given = Buffer.from(value);
    const wanted = Buffer.from(expected);
    return given.length === wanted.length && (0, node_crypto_1.timingSafeEqual)(given, wanted);
};
exports.isRequestSignature = isRequestSignature;
const hasValidSignature = (req, sig) => {
    // if the required query parameters are not present, return false
    if (!sig.expiresAt || !sig.issuedAt || !sig.hash) {
        if (process.env["LOG_CDN_SIGNATURES"])
            console.warn("[Signing] Missing required query parameters for signature validation");
        return false;
    }
    // check if the signature is expired
    if ((0, exports.isExpired)(sig)) {
        if (process.env["LOG_CDN_SIGNATURES"])
            console.warn("[Signing] Signature is expired");
        return false;
    }
    const calcResult = calculateHash(new UrlSignatureData({
        path: sig.path,
        issuedAt: sig.issuedAt,
        expiresAt: sig.expiresAt,
        ip: req.ip,
        userAgent: req.userAgent,
    }));
    const calcd = calcResult.hash;
    const calculated = Buffer.from(calcd);
    const received = Buffer.from(sig.hash);
    console.assert(sig.issuedAt == calcResult.issuedAt, "[Signing] Mismatched issuedAt", {
        is: sig.issuedAt,
        calculated: calcResult.issuedAt,
    });
    console.assert(sig.expiresAt == calcResult.expiresAt, "[Signing] Mismatched expiresAt", {
        ex: sig.expiresAt,
        calculated: calcResult.expiresAt,
    });
    console.assert(calculated.length === received.length, "[Signing] Mismatched hash length", {
        calculated: calculated.length,
        received: received.length,
    });
    const isHashValid = calculated.length === received.length && (0, node_crypto_1.timingSafeEqual)(calculated, received);
    if (!isHashValid)
        if (process.env["LOG_CDN_SIGNATURES"])
            console.warn(`Signature validation for ${sig.path} (is=${sig.issuedAt}, ex=${sig.expiresAt}) failed: calculated: ${calcd}, received: ${sig.hash}`);
    return isHashValid;
};
exports.hasValidSignature = hasValidSignature;
// port of https://github.com/TheArcaneBrony/ArcaneLibs/blob/master/ArcaneLibs/Extensions/DictionaryExtensions.cs#L80
function hexdump(arr, width = 32, colorize = true) {
    const colorizeFunc = colorize ? (val, str) => ConsoleUtils_1.ConsoleUtils.ColoredString(str, ColorUtils_1.ColorUtils.cnv8To24(val)) : (val, str) => str;
    for (let i = 0; i < arr.length; i += width) {
        const end = Math.min(i + width, arr.length);
        const section = arr.slice(i, end);
        console.log(Array.from(section)
            .map((x) => colorizeFunc(x, x.toString(16).toUpperCase()))
            .join(" ")
            .padEnd(3 * section.length), "|", new node_util_1.TextDecoder("utf-8")
            .decode(section)
            .replaceAll("\n", ".")
            .replaceAll("\r", ".")
            .replaceAll("\0", ".")
            .replaceAll("\t", ".")
            .replaceAll("\v", ".")
            .replaceAll("\b", ".")
            .replaceAll("\x07", ".") // \a
            .replaceAll("\f", "."));
    }
}
//# sourceMappingURL=Signing.js.map