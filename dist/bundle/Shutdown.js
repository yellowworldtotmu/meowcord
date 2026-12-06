"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.installClusterShutdownSignals = exports.installShutdownSignals = void 0;
const tslib_1 = require("tslib");
const node_cluster_1 = tslib_1.__importDefault(require("node:cluster"));
const ProcessLifecycle_1 = require("@spacebar/util/util/ProcessLifecycle");
const installShutdownSignals = (startup) => {
    let requested = false;
    const shutdown = () => {
        if (requested)
            return;
        requested = true;
        ProcessLifecycle_1.ProcessLifecycle.requestShutdown();
        const deadline = setTimeout(() => {
            console.error("[Shutdown] Startup or cleanup did not finish within 30 seconds; forcing exit.");
            process.exit(1);
        }, 30_000).unref();
        process.once("exit", () => clearTimeout(deadline));
        Promise.resolve()
            .then(startup)
            .catch((error) => console.error("[Shutdown] Startup failed before shutdown", error))
            .then(async () => {
            await ProcessLifecycle_1.ProcessLifecycle.Shutdown();
            await ProcessLifecycle_1.ProcessLifecycle.Finalize();
            if (node_cluster_1.default.isWorker && process.connected)
                process.disconnect?.();
        })
            .catch((error) => {
            console.error("[Shutdown] Signal cleanup failed", error);
            process.exitCode = 1;
        });
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
};
exports.installShutdownSignals = installShutdownSignals;
const installClusterShutdownSignals = () => {
    let stopping = false;
    const shutdown = () => {
        if (stopping)
            return;
        stopping = true;
        const deadline = setTimeout(() => {
            console.error("[Shutdown] Workers did not exit within 30 seconds; forcing exit.");
            process.exit(1);
        }, 30_000).unref();
        process.once("exit", () => clearTimeout(deadline));
        for (const worker of Object.values(node_cluster_1.default.workers ?? {}))
            worker?.process.kill("SIGTERM");
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
    return () => stopping;
};
exports.installClusterShutdownSignals = installClusterShutdownSignals;
//# sourceMappingURL=Shutdown.js.map