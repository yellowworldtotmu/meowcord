"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendAsset = sendAsset;
exports.fetchUpstreamAsset = fetchUpstreamAsset;
const util_1 = require("@spacebar/util");
const ExternalRequestConfiguration_1 = require("../../util/config/types/ExternalRequestConfiguration");
const file_type_1 = require("file-type");
const Storage_1 = require("./Storage");
const EXTENSION_TYPES = {
    svg: "image/svg+xml",
    json: "application/json",
    lottie: "application/json",
    riv: "application/octet-stream",
    webm: "video/webm",
    mp4: "video/mp4",
    mp3: "audio/mpeg",
    ogg: "audio/ogg",
};
async function sendAsset(res, data, name) {
    const extension = name.split(".").pop()?.toLowerCase() ?? "";
    const type = (await (0, file_type_1.fileTypeFromBuffer)(data))?.mime ??
        EXTENSION_TYPES[extension] ??
        (data.subarray(0, 256).toString("utf8").includes("<svg") ? "image/svg+xml" : "application/octet-stream");
    res.set("Content-Type", type);
    return res.send(data);
}
const inflight = new Map();
const unavailable = new Map();
let cacheWarned = false;
function fetchUpstreamAsset(path, url) {
    const pending = inflight.get(path);
    if (pending)
        return pending;
    const task = (async () => {
        try {
            const cached = await Storage_1.storage.get(path);
            if (cached)
                return cached;
            if (!(0, ExternalRequestConfiguration_1.allowsCdnUpstream)(util_1.Config.get().externalRequests, url))
                return null;
            if ((unavailable.get(path) ?? 0) > Date.now())
                return null;
            if (unavailable.size >= 1024)
                unavailable.delete(unavailable.keys().next().value);
            unavailable.set(path, Date.now() + 30_000);
            const response = url.startsWith("https://cdn.discordapp.com/")
                ? await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "error" })
                : await (0, util_1.fetchPublicUrl)(url, { headers: { accept: "image/*" } }, 0, { maxBytes: util_1.DECORATION_ART_MAX_BYTES, timeoutMs: 15000 });
            if (!response.ok)
                return null;
            const buffer = Buffer.from(await response.arrayBuffer());
            unavailable.delete(path);
            await Storage_1.storage.set(path, buffer, "system:cache").catch((error) => {
                if (cacheWarned)
                    return;
                cacheWarned = true;
                console.warn(`[CDN] serving upstream assets without caching them, the cache write for ${path} failed: ${error?.message ?? error}`);
            });
            return buffer;
        }
        catch {
            return null;
        }
        finally {
            inflight.delete(path);
        }
    })();
    inflight.set(path, task);
    return task;
}
//# sourceMappingURL=upstream.js.map