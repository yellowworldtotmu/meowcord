"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clientAddress = exports.isTrustedProxy = void 0;
const node_net_1 = require("node:net");
const Cloudflare_1 = require("../../util/util/networking/Cloudflare");
const NAMED_RANGES = {
    loopback: [
        ["127.0.0.0", 8],
        ["::1", 128],
    ],
    linklocal: [
        ["169.254.0.0", 16],
        ["fe80::", 10],
    ],
    uniquelocal: [
        ["10.0.0.0", 8],
        ["172.16.0.0", 12],
        ["192.168.0.0", 16],
        ["fc00::", 7],
    ],
};
const trustCache = new Map();
const trustList = (trustedProxies) => {
    if (trustedProxies === true)
        return true;
    const spec = typeof trustedProxies === "string" && trustedProxies.trim() ? trustedProxies : "loopback, linklocal, uniquelocal";
    const cached = trustCache.get(spec);
    if (cached)
        return cached;
    const list = new node_net_1.BlockList();
    for (const entry of spec.split(",").map((part) => part.trim().toLowerCase())) {
        for (const [network, prefix] of NAMED_RANGES[entry] ?? [])
            list.addSubnet(network, prefix, (0, node_net_1.isIP)(network) === 6 ? "ipv6" : "ipv4");
        if (NAMED_RANGES[entry])
            continue;
        const [network, prefix] = entry.split("/");
        const family = (0, node_net_1.isIP)(network);
        if (!family)
            continue;
        const type = family === 6 ? "ipv6" : "ipv4";
        if (prefix === undefined)
            list.addAddress(network, type);
        else
            list.addSubnet(network, Number(prefix), type);
    }
    trustCache.set(spec, list);
    return list;
};
const unmapped = (address) => (address.toLowerCase().startsWith("::ffff:") && (0, node_net_1.isIP)(address.slice(7)) === 4 ? address.slice(7) : address);
const isTrustedProxy = (address, trustedProxies) => {
    if (!address)
        return false;
    const list = trustList(trustedProxies);
    if (list === true)
        return true;
    const plain = unmapped(address);
    const family = (0, node_net_1.isIP)(plain);
    return family !== 0 && list.check(plain, family === 6 ? "ipv6" : "ipv4");
};
exports.isTrustedProxy = isTrustedProxy;
const clientAddress = (request, forwardedFor, trustedProxies) => {
    const peer = request.socket.remoteAddress;
    const header = (forwardedFor || "X-Forwarded-For").toLowerCase();
    if (!(0, exports.isTrustedProxy)(peer, trustedProxies) && !(header !== "x-forwarded-for" && (0, Cloudflare_1.isCloudflareAddress)(peer)))
        return (0, Cloudflare_1.behindCloudflare)(peer, request.headers["cf-connecting-ip"]);
    const forwarded = request.headers[header];
    const last = typeof forwarded === "string"
        ? forwarded
            .split(",")
            .at(header === "x-forwarded-for" ? -1 : 0)
            ?.trim()
        : undefined;
    const address = (last && (0, node_net_1.isIP)(unmapped(last)) ? last : undefined) || peer;
    return header === "x-forwarded-for" ? (0, Cloudflare_1.behindCloudflare)(address, request.headers["cf-connecting-ip"]) : address;
};
exports.clientAddress = clientAddress;
//# sourceMappingURL=ClientAddress.js.map