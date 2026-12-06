"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DomainConnection = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const promises_1 = tslib_1.__importDefault(require("node:dns/promises"));
const node_net_1 = tslib_1.__importDefault(require("node:net"));
const util_1 = require("@spacebar/util");
exports.DomainConnection = {
    normalize(domain) {
        const normalized = domain.trim().toLowerCase().replace(/\.$/, "");
        if (normalized.length > 253 || node_net_1.default.isIP(normalized) || !/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/.test(normalized))
            return undefined;
        return normalized;
    },
    proof(user_id, domain) {
        const secret = util_1.JwtKeypairManager.keypair.privateKey.export({ format: "pem", type: "sec1" });
        return `dh=${node_crypto_1.default.createHmac("sha256", secret).update(`domain-connection:${user_id}:${domain}`).digest("hex").slice(0, 40)}`;
    },
    async verify(domain, proof) {
        const records = await promises_1.default.resolveTxt(`_discord.${domain}`).catch(() => []);
        if (records.some((parts) => parts.join("").trim() === proof))
            return true;
        const res = await (0, util_1.fetchPublicUrl)(`https://${domain}/.well-known/discord`, { redirect: "error" }, 0, { maxBytes: 4096, timeoutMs: 5000 }).catch(() => undefined);
        if (!res?.ok)
            return false;
        return (await res.text().catch(() => "")).slice(0, 1024).trim() === proof;
    },
};
//# sourceMappingURL=domainConnection.js.map