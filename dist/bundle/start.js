"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
process.on("unhandledRejection", console.error);
process.on("uncaughtException", console.error);
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const node_os_1 = tslib_1.__importDefault(require("node:os"));
require("reflect-metadata");
const picocolors_1 = require("picocolors");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const stats_1 = require("./stats");
const Shutdown_1 = require("./Shutdown");
const cores = process.env.THREADS ? parseInt(process.env.THREADS) : 1;
if (node_cluster_1.default.isPrimary) {
    const revInfo = (0, util_1.getRevInfoOrFail)();
    util_1.Logo.printLogo().then(() => {
        const unformatted = `spacebar-server | !! Pre-release build !!`;
        const formatted = `${(0, picocolors_1.blueBright)("spacebar-server")} | ${(0, picocolors_1.redBright)("⚠️ Pre-release build ⚠️")}`;
        console.log((0, picocolors_1.bold)((0, extensions_1.centerString)(unformatted, 86).replace(unformatted, formatted)));
        const shortRev = revInfo.rev ? revInfo.rev.slice(0, 7) : "unknown";
        const unformattedRevisionHeader = `Commit Hash: ${revInfo.rev !== null ? `${revInfo.rev} (${shortRev})` : "Unknown"}`;
        const formattedRevisionHeader = `Commit Hash: ${revInfo.rev !== null ? `${(0, picocolors_1.cyan)(revInfo.rev)} (${(0, picocolors_1.yellow)(shortRev)})` : "Unknown"}`;
        console.log((0, picocolors_1.bold)((0, extensions_1.centerString)(unformattedRevisionHeader, 86).replace(unformattedRevisionHeader, formattedRevisionHeader)));
        const modifiedTime = new Date(revInfo.lastModified * 1000);
        const unformattedLastModified = `Last Updated: ${revInfo.lastModified !== 0 ? `${modifiedTime.toUTCString()}` : "Unknown"}`;
        const formattedLastModified = `Last Updated: ${revInfo.lastModified !== 0 ? `${(0, picocolors_1.cyan)(modifiedTime.toUTCString())}` : "Unknown"}`;
        console.log((0, picocolors_1.bold)((0, extensions_1.centerString)(unformattedLastModified, 86).replace(unformattedLastModified, formattedLastModified)));
        if (revInfo.rev == null) {
            console.log((0, picocolors_1.yellow)(`Warning: Git is not installed or not in PATH, or the server is not running from a Git repository.`));
        }
        console.log(`Cores: ${(0, picocolors_1.cyan)(node_os_1.default.cpus().length)} (Using ${cores} thread(s).)`);
        (0, stats_1.initStats)();
        console.log(`[Process] Starting with ${cores} threads`);
        if (cores === 1) {
            require("./Server");
        }
        else {
            process.env.EVENT_TRANSMISSION = "process";
            const isStopping = (0, Shutdown_1.installClusterShutdownSignals)();
            // Fork workers.
            for (let i = 0; i < cores; i++) {
                node_cluster_1.default.fork();
                console.log(`[Process] Worker ${(0, picocolors_1.cyan)(i)} started.`);
            }
            node_cluster_1.default.on("message", (sender, message) => {
                for (const worker of Object.values(node_cluster_1.default.workers ?? {}))
                    worker?.send(message);
            });
            node_cluster_1.default.on("exit", (worker) => {
                if (isStopping())
                    return;
                console.log(`[Worker] ${(0, picocolors_1.red)(`PID ${worker.process.pid} died, restarting ...`)}`);
                node_cluster_1.default.fork();
            });
        }
    });
}
else {
    require("./Server");
}
//# sourceMappingURL=start.js.map