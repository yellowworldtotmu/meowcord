"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.describeHostAnswer = exports.describeHostFailure = void 0;
const ApiError_1 = require("../ApiError");
const PublicFetchError_1 = require("../networking/PublicFetchError");
const Protocol_1 = require("./Protocol");
const OLD_UNKNOWN_SENDER = /doesn't federate with the sender/i;
const describeHostFailure = (instance, error) => {
    if (error instanceof Protocol_1.FederationRequestError)
        return error;
    const kind = (0, PublicFetchError_1.publicFetchFailure)(error);
    const detail = String(error?.message ?? error);
    if (kind === "timeout")
        return new Protocol_1.FederationRequestError("host_timeout", `${instance} didn't answer in time. It may be down or overloaded, so try again later.`, 504);
    if (kind === "proxy")
        return new Protocol_1.FederationRequestError("proxy_error", `This instance couldn't send the request to ${instance} through its outbound proxy: ${detail}`, 502);
    if (kind === "tls")
        return new Protocol_1.FederationRequestError("host_unreachable", `${instance} has a broken HTTPS setup: ${detail}`, 502);
    if (kind === "dns" || kind === "unreachable")
        return new Protocol_1.FederationRequestError("host_unreachable", `Couldn't reach ${instance}. It may be down, so try again later. (${detail})`, 502);
    if (!(error instanceof PublicFetchError_1.PublicFetchError))
        console.warn(`[Federation] Request to ${instance} failed:`, error);
    return new Protocol_1.FederationRequestError("host_unreachable", `Couldn't reach ${instance}: ${detail}`, 502);
};
exports.describeHostFailure = describeHostFailure;
const describeHostAnswer = (instance, status, body, own) => {
    const raw = (body && typeof body === "object" ? body : {});
    const clientStatus = status === 401 ? 403 : status === 429 ? 429 : status >= 500 || status < 400 ? 502 : status;
    if (typeof raw.code === "string" && typeof raw.error === "string") {
        if (raw.code === "not_federated" && OLD_UNKNOWN_SENDER.test(raw.error))
            return new Protocol_1.FederationRequestError("unknown_sender", `${instance} doesn't accept requests from ${own ?? "this instance"} yet. Its copy of the registry list may be older than this instance's approval, since instances fetch it every 5 minutes, or its admins may have blocked this instance. Try again in a few minutes.`, 403);
        return new Protocol_1.FederationRequestError(raw.code.slice(0, 64), raw.error.slice(0, 500), clientStatus);
    }
    const message = typeof raw.message === "string" && raw.message.trim() ? raw.message.slice(0, 500) : null;
    if (message && status >= 400 && status < 500)
        return typeof raw.code === "number" && Number.isSafeInteger(raw.code)
            ? new ApiError_1.ApiError(message, raw.code, clientStatus)
            : new Protocol_1.FederationRequestError(`host_${status}`, message, clientStatus);
    if (typeof raw.raw === "string")
        return new Protocol_1.FederationRequestError("host_bad_response", `${instance} answered HTTP ${status} with a page instead of a Meowcord response. It may be down, updating, or behind a misconfigured proxy.`, 502);
    return new Protocol_1.FederationRequestError("host_error", `${instance} answered HTTP ${status}${message ? `: ${message}` : ""}. Try again later.`, 502);
};
exports.describeHostAnswer = describeHostAnswer;
//# sourceMappingURL=HostErrors.js.map