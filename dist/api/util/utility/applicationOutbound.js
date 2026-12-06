"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withApplicationOutbound = withApplicationOutbound;
exports.proxyApplicationRequest = proxyApplicationRequest;
const promises_1 = require("node:dns/promises");
const node_net_1 = require("node:net");
const node_http_1 = require("node:http");
const node_https_1 = require("node:https");
const node_stream_1 = require("node:stream");
const promises_2 = require("node:stream/promises");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const active = new Map();
let total = 0;
async function withApplicationOutbound(applicationId, operation) {
    if (!util_1.Config.get().externalRequests.thirdParty)
        throw new HTTPError_1.HTTPError("External application requests are disabled", 503);
    if (total >= 16 || (active.get(applicationId) ?? 0) >= 4)
        throw new HTTPError_1.HTTPError("Application outbound requests are busy", 503);
    total++;
    active.set(applicationId, (active.get(applicationId) ?? 0) + 1);
    try {
        return await operation();
    }
    finally {
        total--;
        const remaining = (active.get(applicationId) ?? 1) - 1;
        if (remaining)
            active.set(applicationId, remaining);
        else
            active.delete(applicationId);
    }
}
const requestHeaders = ["accept", "accept-language", "content-type", "cache-control", "range", "if-none-match", "if-modified-since", "if-range"];
const responseHeaders = ["content-type", "cache-control", "etag", "last-modified", "expires", "content-range", "accept-ranges", "location", "vary", "content-disposition"];
const bounded = (limit) => {
    let bytes = 0;
    return new node_stream_1.Transform({
        transform(chunk, _encoding, callback) {
            bytes += chunk.length;
            callback(bytes > limit ? new HTTPError_1.HTTPError("Application proxy byte limit exceeded", 413) : null, chunk);
        },
    });
};
async function proxyApplicationRequest(applicationId, url, req, res) {
    return withApplicationOutbound(applicationId, async () => {
        const target = new URL(url);
        if (!["https:", "http:"].includes(target.protocol) || target.username || target.password)
            throw new HTTPError_1.HTTPError("Invalid activity target", 502);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        const abort = () => controller.abort();
        const close = () => {
            if (!res.writableEnded)
                abort();
        };
        req.once("aborted", abort);
        res.once("close", close);
        let cancelDns = () => { };
        try {
            const host = target.hostname.replace(/^\[|\]$/g, "");
            const addresses = (0, node_net_1.isIP)(host)
                ? [{ address: host, family: (0, node_net_1.isIP)(host) }]
                : await Promise.race([
                    (0, promises_1.lookup)(host, { all: true, verbatim: true }),
                    new Promise((_, reject) => {
                        cancelDns = () => reject(new HTTPError_1.HTTPError("Activity proxy timed out", 504));
                        controller.signal.addEventListener("abort", cancelDns, { once: true });
                    }),
                ]);
            controller.signal.throwIfAborted();
            if (!addresses.length || (!util_1.Config.get().security.allowPrivateNetworkRequests && addresses.some(({ address }) => (0, util_1.isPrivateAddress)(address))))
                throw new HTTPError_1.HTTPError("Activity target is not public", 502);
            const address = addresses[0];
            const headers = { "accept-encoding": "identity" };
            for (const name of requestHeaders)
                if (req.headers[name])
                    headers[name] = req.headers[name];
            const length = req.headers["content-length"];
            if (length && (typeof length !== "string" || !/^\d+$/.test(length) || Number(length) > 8 * 1024 * 1024))
                throw new HTTPError_1.HTTPError("Activity request exceeds byte limit", 413);
            await new Promise((resolve, reject) => {
                const upstream = (target.protocol === "https:" ? node_https_1.request : node_http_1.request)(target, {
                    method: req.method,
                    headers,
                    agent: false,
                    signal: controller.signal,
                    family: address.family,
                    lookup: (_hostname, options, callback) => callback(null, options.all ? [address] : address.address, address.family),
                }, (response) => {
                    try {
                        const size = response.headers["content-length"];
                        if (size && (!/^\d+$/.test(size) || Number(size) > 32 * 1024 * 1024))
                            throw new HTTPError_1.HTTPError("Activity response exceeds byte limit", 502);
                        if (response.headers["content-encoding"] && response.headers["content-encoding"] !== "identity")
                            throw new HTTPError_1.HTTPError("Compressed activity response refused", 502);
                        res.status(response.statusCode ?? 502);
                        for (const name of responseHeaders)
                            if (response.headers[name] !== undefined)
                                res.setHeader(name, response.headers[name]);
                        (0, promises_2.pipeline)(response, bounded(32 * 1024 * 1024), res, {
                            signal: controller.signal,
                        }).then(resolve, reject);
                    }
                    catch (error) {
                        response.destroy();
                        upstream.destroy();
                        reject(error);
                    }
                });
                upstream.on("error", reject);
                if (["GET", "HEAD"].includes(req.method))
                    upstream.end();
                else
                    (0, promises_2.pipeline)(req, bounded(8 * 1024 * 1024), upstream, { signal: controller.signal }).catch(reject);
            });
        }
        finally {
            controller.abort();
            clearTimeout(timer);
            controller.signal.removeEventListener("abort", cancelDns);
            req.removeListener("aborted", abort);
            res.removeListener("close", close);
        }
    });
}
//# sourceMappingURL=applicationOutbound.js.map