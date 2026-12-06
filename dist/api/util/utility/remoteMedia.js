"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadRemoteMedia = void 0;
const promises_1 = require("node:dns/promises");
const node_http_1 = require("node:http");
const node_https_1 = require("node:https");
const node_net_1 = require("node:net");
const node_buffer_1 = require("node:buffer");
const PublicNetwork_1 = require("@spacebar/util/util/networking/PublicNetwork");
const SocksTransport_1 = require("@spacebar/util/util/networking/SocksTransport");
const resolveMediaHost = async (hostname, signal) => {
    let onAbort = () => { };
    try {
        return await Promise.race([
            (0, promises_1.lookup)(hostname, { all: true, verbatim: true }),
            new Promise((_, reject) => {
                onAbort = () => reject(new Error("Media download timed out"));
                signal.addEventListener("abort", onAbort, { once: true });
            }),
        ]);
    }
    finally {
        signal.removeEventListener("abort", onAbort);
    }
};
const publicMediaAddress = async (url, signal) => {
    signal.throwIfAborted();
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
        throw new Error("Media URL must use public HTTP or HTTPS without credentials");
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = (0, node_net_1.isIP)(hostname) ? [{ address: hostname, family: (0, node_net_1.isIP)(hostname) }] : await resolveMediaHost(hostname, signal);
    signal.throwIfAborted();
    if (!addresses.length || addresses.some(({ address }) => (0, PublicNetwork_1.isPrivateAddress)(address)))
        throw new Error("Media URL must resolve only to public addresses");
    return addresses[0];
};
const readMediaResponse = async (response, maxBytes) => {
    const encoding = response.headers["content-encoding"];
    if (encoding && encoding !== "identity")
        throw new Error("Compressed remote media is not supported");
    const declaredSize = response.headers["content-length"];
    if (declaredSize && (!/^\d+$/.test(declaredSize) || Number(declaredSize) > maxBytes))
        throw new Error("Remote media exceeds the download size limit");
    const chunks = [];
    let bytes = 0;
    for await (const part of response) {
        const chunk = Buffer.from(part);
        bytes += chunk.length;
        if (bytes > maxBytes)
            throw new Error("Remote media exceeds the download size limit");
        chunks.push(chunk);
    }
    if (!response.complete)
        throw new Error("Remote media response was interrupted");
    return new node_buffer_1.Blob(chunks, { type: response.headers["content-type"] || "application/octet-stream" });
};
const downloadRemoteMedia = async (source, maxBytes, timeoutMs = 15000) => {
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || !Number.isSafeInteger(timeoutMs) || timeoutMs <= 0)
        throw new Error("Invalid media download limits");
    if ((0, SocksTransport_1.outboundProxy)() !== "direct") {
        const response = await (0, PublicNetwork_1.fetchPublicUrl)(new URL(source).href, { headers: { accept: "*/*" } }, 3, {
            maxBytes: Math.min(maxBytes, 64 * 1024 * 1024),
            timeoutMs: Math.min(timeoutMs, 30000),
        });
        if (!response.ok)
            throw new Error(`Remote media answered ${response.status}`);
        return response.blob();
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error("Media download timed out")), timeoutMs);
    const download = async (url, redirects) => {
        const address = await publicMediaAddress(url, controller.signal);
        return new Promise((resolve, reject) => {
            const request = (url.protocol === "https:" ? node_https_1.request : node_http_1.request)(url, {
                agent: false,
                family: address.family,
                signal: controller.signal,
                headers: { "accept-encoding": "identity" },
                lookup: (_hostname, options, callback) => callback(null, options.all ? [address] : address.address, address.family),
            }, (response) => {
                const status = response.statusCode || 0;
                if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
                    response.destroy();
                    if (redirects === 0)
                        return reject(new Error("Too many remote media redirects"));
                    let destination;
                    try {
                        destination = new URL(response.headers.location, url);
                    }
                    catch {
                        return reject(new Error("Invalid remote media redirect URL"));
                    }
                    download(destination, redirects - 1).then(resolve, reject);
                    return;
                }
                if (status < 200 || status >= 300) {
                    response.destroy();
                    return reject(new Error("Remote media did not return a successful response"));
                }
                readMediaResponse(response, maxBytes).then(resolve, (error) => {
                    response.destroy();
                    reject(error);
                });
            });
            request.on("error", reject);
            request.end();
        });
    };
    try {
        return await download(new URL(source), 3);
    }
    finally {
        clearTimeout(timer);
    }
};
exports.downloadRemoteMedia = downloadRemoteMedia;
//# sourceMappingURL=remoteMedia.js.map