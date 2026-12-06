"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const Server_1 = require("./Server");
const server = new Server_1.CDNServer({ port: Number(process.env.PORT) || 3003 });
server
    .start()
    .then(() => {
    if (node_fs_1.default.existsSync("/proc/self/comm"))
        node_fs_1.default.writeFileSync("/proc/self/comm", `spacebar-cdn-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : server.options.port}`);
    process.title = `sb-cdn-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : server.options.port}`;
    console.log("[Server] started on :" + server.options.port);
})
    .catch((e) => console.error("[Server] Error starting: ", e));
module.exports = server;
//# sourceMappingURL=start.js.map