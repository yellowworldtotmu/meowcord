"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_net_1 = require("node:net");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const SocksTransport_1 = require("@spacebar/util/util/networking/SocksTransport");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Outbound proxy and link preview health" }), async (req, res) => {
    if ((0, util_1.hasPublicFetchOverride)())
        return res.json({ mode: "platform", proxy: null, reachable: null, problem: null, third_party: util_1.Config.get().externalRequests.thirdParty });
    const status = (0, SocksTransport_1.outboundProxyStatus)();
    const { proxy } = status;
    const reachable = proxy
        ? await new Promise((resolve) => {
            const socket = (0, node_net_1.connect)({ host: proxy.host, port: proxy.port, timeout: 2000 });
            const finish = (result) => {
                socket.destroy();
                resolve(result);
            };
            socket.once("connect", () => finish(true));
            socket.once("timeout", () => finish(false));
            socket.once("error", () => finish(false));
        })
        : null;
    res.json({
        mode: status.mode,
        proxy: proxy ? `${proxy.host}:${proxy.port}` : null,
        reachable,
        problem: status.problem ?? (reachable === false ? `The SOCKS5 proxy at ${proxy?.host}:${proxy?.port} refused the connection or didn't answer within 2 seconds` : null),
        third_party: util_1.Config.get().externalRequests.thirdParty,
    });
});
exports.default = router;
//# sourceMappingURL=network.js.map