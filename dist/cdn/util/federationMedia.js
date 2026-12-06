"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendRemoteMemberMedia = exports.extension = exports.sendRemoteFallback = exports.sendRemoteMedia = exports.sendFederationError = exports.requestSearch = void 0;
const util_1 = require("@spacebar/util");
const federationMedia_1 = require("@spacebar/api/util/utility/federationMedia");
const CONTENT_SECURITY_POLICY = "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox";
const requestSearch = (req) => {
    const index = req.originalUrl.indexOf("?");
    return index === -1 ? "" : req.originalUrl.slice(index);
};
exports.requestSearch = requestSearch;
const sendFederationError = (res, error) => {
    const known = error instanceof federationMedia_1.FederationMediaError;
    const status = known ? error.status : 502;
    if (known && error.retryAfter)
        res.setHeader("Retry-After", String(error.retryAfter));
    res.setHeader("Cache-Control", status === 404 ? "public, max-age=60" : "no-store");
    return res
        .status(status)
        .type("text/plain")
        .send(known ? error.message : "The remote instance could not be reached");
};
exports.sendFederationError = sendFederationError;
const sendRemoteMedia = async (req, res, instance, pathname, search) => {
    let media;
    try {
        media = await (0, federationMedia_1.fetchRemoteMedia)(instance, pathname, search);
    }
    catch (error) {
        return (0, exports.sendFederationError)(res, error);
    }
    res.setHeader("Content-Type", media.contentType);
    res.setHeader("Cache-Control", `public, max-age=${(0, federationMedia_1.federationMediaCacheSeconds)()}`);
    res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Accept-Ranges", "bytes");
    if (media.etag)
        res.setHeader("ETag", media.etag);
    if (media.lastModified)
        res.setHeader("Last-Modified", media.lastModified);
    if (media.etag && req.headers["if-none-match"] === media.etag)
        return res.status(304).end();
    const range = (0, util_1.parseByteRange)(req.headers.range, media.size);
    if (range === "invalid") {
        res.setHeader("Content-Range", `bytes */${media.size}`);
        return res.status(416).end();
    }
    const body = range ? media.body.subarray(range.start, range.end + 1) : media.body;
    if (range)
        res.status(206).setHeader("Content-Range", `bytes ${range.start}-${range.end}/${media.size}`);
    res.setHeader("Content-Length", String(body.length));
    return req.method === "HEAD" ? res.end() : res.end(body);
};
exports.sendRemoteMedia = sendRemoteMedia;
const sendRemoteFallback = async (req, res, localId, remotePath) => {
    const target = await (0, federationMedia_1.remoteMediaFor)(localId.split(".")[0]);
    if (!target)
        return false;
    await (0, exports.sendRemoteMedia)(req, res, target.instance, remotePath(target.remoteId), (0, exports.requestSearch)(req));
    return true;
};
exports.sendRemoteFallback = sendRemoteFallback;
const extension = (name) => /\.[A-Za-z0-9]{2,6}$/.exec(name)?.[0] ?? "";
exports.extension = extension;
const sendRemoteMemberMedia = async (req, res, guildId, userId, kind, hash) => {
    const [guild, user] = await Promise.all([(0, federationMedia_1.remoteMediaFor)(guildId), (0, federationMedia_1.remoteMediaFor)(userId)]);
    if (!guild || !user || guild.instance !== user.instance)
        return false;
    await (0, exports.sendRemoteMedia)(req, res, guild.instance, `/guilds/${guild.remoteId}/users/${user.remoteId}/${kind}/${hash}`, (0, exports.requestSearch)(req));
    return true;
};
exports.sendRemoteMemberMedia = sendRemoteMemberMedia;
//# sourceMappingURL=federationMedia.js.map