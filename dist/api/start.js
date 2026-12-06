"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("uncaughtException", console.error);
process.on("unhandledRejection", console.error);
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const node_os_1 = tslib_1.__importDefault(require("node:os"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const Server_1 = require("./Server");
let cores = 1;
try {
    cores = Number(process.env.THREADS) || node_os_1.default.cpus().length;
}
catch {
    console.log("[API] Failed to get thread count! Using 1...");
}
if (node_cluster_1.default.isPrimary && process.env.NODE_ENV == "production") {
    console.log(`Primary PID: ${process.pid}`);
    // Fork workers.
    for (let i = 0; i < cores; i++) {
        node_cluster_1.default.fork();
    }
    node_cluster_1.default.on("exit", (worker) => {
        console.log(`Worker ${worker.process.pid} died, restarting worker`);
        node_cluster_1.default.fork();
    });
}
else {
    const port = Number(process.env.PORT) || 3001;
    if (node_fs_1.default.existsSync("/proc/self/comm"))
        node_fs_1.default.writeFileSync("/proc/self/comm", `spacebar-api-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`);
    process.title = `sb-api-${node_cluster_1.default.worker ? node_cluster_1.default.worker.id : port}`;
    const server = new Server_1.SpacebarServer({ port });
    server.start().catch(console.error);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    global.server = server;
}
//# sourceMappingURL=start.js.map