"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolvePublicIp = void 0;
const promises_1 = require("node:dns/promises");
const node_net_1 = require("node:net");
const promises_2 = require("node:timers/promises");
const resolvePublicIp = async (host, timeoutMs = 15000) => {
    if ((0, node_net_1.isIP)(host))
        return host;
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        try {
            return (await (0, promises_1.lookup)(host, { family: 4 })).address;
        }
        catch (error) {
            if (Date.now() > deadline)
                throw error;
            await (0, promises_2.setTimeout)(250);
        }
    }
};
exports.resolvePublicIp = resolvePublicIp;
//# sourceMappingURL=PublicIp.js.map