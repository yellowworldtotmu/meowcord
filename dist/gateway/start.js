"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
const Server_1 = require("./Server");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
let port = Number(process.env.PORT);
if (isNaN(port))
    port = 3002;
const server = new Server_1.GatewayServer({
    port,
});
if (node_fs_1.default.existsSync("/proc/self/comm"))
    node_fs_1.default.writeFileSync("/proc/self/comm", `spacebar-gw-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`);
process.title = `sb-gw-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`;
server.start().then(() => { });
//# sourceMappingURL=start.js.map