"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicFetchFailure = exports.PublicFetchError = void 0;
class PublicFetchError extends Error {
    kind;
    cause;
    constructor(kind, message, cause) {
        super(message);
        this.kind = kind;
        this.cause = cause;
        this.name = "PublicFetchError";
    }
}
exports.PublicFetchError = PublicFetchError;
const publicFetchFailure = (error) => {
    if (error instanceof PublicFetchError)
        return error.kind;
    const code = error?.code ?? "";
    const text = String(error?.message ?? error);
    if (code === "ETIMEDOUT" || /timed out/i.test(text))
        return "timeout";
    if (["ENOTFOUND", "EAI_AGAIN", "EAI_NONAME"].includes(code) || /resolves to a forbidden address|has no reachable address/.test(text))
        return "dns";
    if (["ECONNREFUSED", "ECONNRESET", "ENETUNREACH", "EHOSTUNREACH", "EADDRNOTAVAIL", "EPIPE"].includes(code) ||
        /could not reach the host|closed early|socket hang up/i.test(text))
        return "unreachable";
    if (/certificate|tls|ssl|self.signed|ERR_TLS/i.test(`${code} ${text}`))
        return "tls";
    if (/outbound proxy|PUBLIC_FETCH_PROXY/.test(text))
        return "proxy";
    return "other";
};
exports.publicFetchFailure = publicFetchFailure;
//# sourceMappingURL=PublicFetchError.js.map