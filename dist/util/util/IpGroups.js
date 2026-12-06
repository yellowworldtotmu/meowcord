"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sameIpGroup = exports.plainIp = void 0;
exports.expandIpv6 = expandIpv6;
exports.ipGroup = ipGroup;
exports.parseIpRange = parseIpRange;
exports.ipRangeMatcher = ipRangeMatcher;
const node_net_1 = require("node:net");
const MAPPED_V4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;
const plainIp = (value) => {
    if (typeof value !== "string")
        return null;
    const trimmed = value.trim();
    if (!trimmed)
        return null;
    const ip = MAPPED_V4.exec(trimmed)?.[1] ?? trimmed;
    return (0, node_net_1.isIP)(ip) ? ip.toLowerCase() : null;
};
exports.plainIp = plainIp;
function expandIpv6(value) {
    const address = value.split("%")[0].toLowerCase();
    if ((0, node_net_1.isIP)(address) !== 6)
        return null;
    const embedded = /(\d{1,3}(?:\.\d{1,3}){3})$/.exec(address)?.[1];
    const hex = embedded
        ? (() => {
            const [a, b, c, d] = embedded.split(".").map(Number);
            return `${address.slice(0, -embedded.length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
        })()
        : address;
    const [head, tail] = hex.split("::");
    const parse = (part) => (part ? part.split(":").map((group) => Number.parseInt(group, 16)) : []);
    const left = parse(head);
    const right = parse(tail);
    const fill = hex.includes("::") ? 8 - left.length - right.length : 0;
    return [...left, ...new Array(fill).fill(0), ...right];
}
function ipGroup(value) {
    const ip = (0, exports.plainIp)(value);
    if (!ip)
        return null;
    if ((0, node_net_1.isIP)(ip) === 4)
        return { key: ip, family: 4, ip, pattern: ip };
    const groups = expandIpv6(ip);
    if (!groups)
        return null;
    const network = new URL(`http://[${[...groups.slice(0, 4), 0, 0, 0, 0].map((group) => group.toString(16)).join(":")}]`).hostname.slice(1, -1);
    return {
        key: `${network}/64`,
        family: 6,
        ip,
        pattern: groups[0] ? `${groups[0].toString(16)}:%` : "%:%",
    };
}
const sameIpGroup = (a, b) => {
    const left = ipGroup(a);
    return !!left && left.key === ipGroup(b)?.key;
};
exports.sameIpGroup = sameIpGroup;
function parseIpRange(entry) {
    const [address, bits, ...rest] = entry.trim().split("/");
    if (rest.length)
        return null;
    const ip = (0, exports.plainIp)(address);
    if (!ip)
        return null;
    const family = (0, node_net_1.isIP)(ip);
    const max = family === 4 ? 32 : 128;
    if (bits === undefined)
        return { ip, family, prefix: max };
    if (!/^\d{1,3}$/.test(bits))
        return null;
    const prefix = Number(bits);
    return prefix <= max ? { ip, family, prefix } : null;
}
function ipRangeMatcher(entries) {
    const list = new node_net_1.BlockList();
    let count = 0;
    for (const entry of entries) {
        const range = parseIpRange(entry);
        if (!range)
            continue;
        list.addSubnet(range.ip, range.prefix, range.family === 4 ? "ipv4" : "ipv6");
        count++;
    }
    return (value) => {
        if (!count)
            return false;
        const ip = (0, exports.plainIp)(value);
        if (!ip)
            return false;
        return list.check(ip.split("%")[0], (0, node_net_1.isIP)(ip) === 4 ? "ipv4" : "ipv6");
    };
}
//# sourceMappingURL=IpGroups.js.map