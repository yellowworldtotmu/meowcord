"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.federationBodyLimit = exports.ByteBudget = exports.UNVERIFIED_BODY_BUDGET = exports.FEDERATION_BODY_LIMIT = exports.RELAY_BODY_LIMIT = void 0;
exports.precheckSignedRequest = precheckSignedRequest;
const Protocol_1 = require("./Protocol");
exports.RELAY_BODY_LIMIT = 40 * 1024 * 1024;
exports.FEDERATION_BODY_LIMIT = 4 * 1024 * 1024;
exports.UNVERIFIED_BODY_BUDGET = 128 * 1024 * 1024;
class ByteBudget {
    limit;
    #used = 0;
    constructor(limit) {
        this.limit = limit;
    }
    reserve(bytes) {
        if (!Number.isSafeInteger(bytes) || bytes < 0 || this.#used + bytes > this.limit)
            return null;
        this.#used += bytes;
        let released = false;
        return () => {
            if (released)
                return;
            released = true;
            this.#used -= bytes;
        };
    }
    get used() {
        return this.#used;
    }
}
exports.ByteBudget = ByteBudget;
const single = (headers, name) => {
    const value = headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const federationBodyLimit = (path) => (/^\/relay\/?$/.test(path) ? exports.RELAY_BODY_LIMIT : exports.FEDERATION_BODY_LIMIT);
exports.federationBodyLimit = federationBodyLimit;
function precheckSignedRequest(headers, path, now = Date.now()) {
    const sender = (0, Protocol_1.signedRequestSender)(headers);
    const timestamp = single(headers, Protocol_1.FEDERATION_HEADERS.timestamp) ?? "";
    if (!/^\d{1,16}$/.test(timestamp) || Math.abs(now - Number(timestamp)) > Protocol_1.SIGNED_REQUEST_WINDOW)
        throw new Protocol_1.FederationRequestError("bad_timestamp", "Meowcord-Timestamp is missing or more than 5 minutes off");
    if (!/^[A-Za-z0-9_-]{22}$/.test(single(headers, Protocol_1.FEDERATION_HEADERS.nonce) ?? ""))
        throw new Protocol_1.FederationRequestError("bad_signature", "Meowcord-Nonce is not 16 bytes");
    if (!/^[A-Za-z0-9_-]{86}$/.test(single(headers, Protocol_1.FEDERATION_HEADERS.signature) ?? ""))
        throw new Protocol_1.FederationRequestError("bad_signature", "Meowcord-Signature is not 64 bytes");
    const limit = (0, exports.federationBodyLimit)(path);
    const declared = single(headers, "content-length");
    const chunked = /chunked/i.test(single(headers, "transfer-encoding") ?? "");
    if (declared !== undefined && (!/^\d{1,12}$/.test(declared) || Number(declared) > limit))
        throw new Protocol_1.FederationRequestError("too_large", "The body is too large", 413);
    if (single(headers, "content-encoding") && single(headers, "content-encoding") !== "identity")
        throw new Protocol_1.FederationRequestError("bad_request", "Compressed bodies aren't accepted", 415);
    return { sender, limit, reserve: declared !== undefined ? Number(declared) : chunked ? limit : 0 };
}
//# sourceMappingURL=Limits.js.map