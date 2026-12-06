"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_TRUSTED_PROXIES = void 0;
exports.isCloudflareAddress = isCloudflareAddress;
exports.behindCloudflare = behindCloudflare;
exports.headerAddress = headerAddress;
exports.resolveClientAddress = resolveClientAddress;
exports.useClientAddress = useClientAddress;
const node_net_1 = require("node:net");
const cloudflare = new node_net_1.BlockList();
for (const range of [
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
]) {
    const [network, prefix] = range.split("/");
    cloudflare.addSubnet(network, Number(prefix), "ipv4");
}
for (const range of ["2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32"]) {
    const [network, prefix] = range.split("/");
    cloudflare.addSubnet(network, Number(prefix), "ipv6");
}
const plain = (address) => {
    const trimmed = address.trim();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(trimmed);
    return mapped ? mapped[1] : trimmed;
};
exports.DEFAULT_TRUSTED_PROXIES = "loopback, linklocal, uniquelocal";
function isCloudflareAddress(address) {
    if (!address)
        return false;
    const ip = plain(address);
    const family = (0, node_net_1.isIP)(ip);
    return family !== 0 && cloudflare.check(ip, family === 6 ? "ipv6" : "ipv4");
}
function behindCloudflare(address, connectingIp) {
    if (!isCloudflareAddress(address) || typeof connectingIp !== "string")
        return address;
    const ip = plain(connectingIp);
    return (0, node_net_1.isIP)(ip) ? ip : address;
}
function headerAddress(value) {
    const raw = Array.isArray(value) ? value.at(-1) : value;
    const first = raw?.split(",")[0];
    if (!first)
        return undefined;
    const ip = plain(first);
    return (0, node_net_1.isIP)(ip) ? ip : undefined;
}
function resolveClientAddress(req, forwardedFor) {
    const header = forwardedFor?.trim().toLowerCase();
    if (header && header !== "x-forwarded-for") {
        const peer = req.socket.remoteAddress;
        const trust = req.app.get("trust proxy fn");
        const fromProxy = !!peer && (isCloudflareAddress(peer) || !!trust?.(peer, 0));
        return (fromProxy && headerAddress(req.headers[header])) || req.ip;
    }
    return behindCloudflare(req.ip, req.headers["cf-connecting-ip"]);
}
function useClientAddress(app, security) {
    app.set("trust proxy", security().trustedProxies || exports.DEFAULT_TRUSTED_PROXIES);
    app.use((req, _res, next) => {
        const ip = resolveClientAddress(req, security().forwardedFor);
        if (ip !== req.ip)
            Object.defineProperty(req, "ip", { value: ip, configurable: true, enumerable: true });
        next();
    });
}
//# sourceMappingURL=Cloudflare.js.map