"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const Server_1 = require("./Server");
const port = Number(process.env.PORT) || 3004;
const server = new Server_1.WebrtcServer({
    port,
});
if (node_fs_1.default.existsSync("/proc/self/comm"))
    node_fs_1.default.writeFileSync("/proc/self/comm", `spacebar-wrtc-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`);
process.title = `sb-wrtc-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`;
server.start().catch((e) => console.error("Failed to start WebRTC server:", e));
//# sourceMappingURL=start.js.map