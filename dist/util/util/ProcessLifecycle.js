"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemdLifecycle = exports.ProcessLifecycle = void 0;
const tslib_1 = require("tslib");
const node_async_hooks_1 = require("node:async_hooks");
const node_events_1 = tslib_1.__importDefault(require("node:events"));
const node_unix_socket_1 = require("node-unix-socket");
class ProcessLifecycle {
    static state = "starting";
    static shutdownRequested = false;
    static dispatchingShutdown = false;
    static finalizeRequested = false;
    static finalizing;
    static finalizer = new node_async_hooks_1.AsyncLocalStorage();
    static eventEmitter = new node_events_1.default();
    static requestShutdown() {
        if (this.shutdownRequested)
            return;
        this.shutdownRequested = true;
        this.eventEmitter.emit("shutdownRequested");
    }
    // to be ran after startup is finished
    static async Ready() {
        if (this.shutdownRequested)
            return;
        await this.emitAsync((this.state = "running"));
        if (this.shutdownRequested)
            return;
        await SystemdLifecycle.sendReady();
    }
    static async Shutdown() {
        this.requestShutdown();
        if (this.state === "stopping" || this.state === "draining" || this.state === "stopped")
            return;
        this.state = "stopping";
        const deadline = setTimeout(() => {
            console.error("[Shutdown] Process did not exit within 30 seconds; forcing exit.");
            process.exit(1);
        }, 30_000);
        deadline.unref();
        this.dispatchingShutdown = true;
        try {
            await SystemdLifecycle.sendStopping();
            await this.emitAsync("stopping");
        }
        finally {
            this.dispatchingShutdown = false;
            if (this.finalizeRequested)
                await this.Finalize();
        }
    }
    static Finalize() {
        if (this.finalizer.getStore())
            return Promise.resolve();
        if (this.finalizing)
            return this.finalizing;
        if (this.state === "stopped")
            return Promise.resolve();
        if (this.dispatchingShutdown) {
            this.finalizeRequested = true;
            return Promise.resolve();
        }
        this.state = "draining";
        this.finalizing = Promise.resolve().then(() => this.finalizer.run(true, async () => {
            await this.emitAsync("draining");
            this.state = "stopped";
            await this.emitAsync("stopped");
        }));
        return this.finalizing;
    }
    // emit, except it awaits promises
    static async emitAsync(eventName) {
        for (const evt of this.eventEmitter.listeners(eventName)) {
            // noinspection JSVoidFunctionReturnValueUsed - we want to handle async functions blocking aswell
            const res = evt();
            if (res)
                await res;
        }
    }
}
exports.ProcessLifecycle = ProcessLifecycle;
const whyIsNodeRunning = process.env.TRACE_ACTIVE_HANDLES ? import("why-is-node-running") : undefined;
process.on("SIGUSR1", async () => {
    console.log("Handling SIGUSR1:");
    if (whyIsNodeRunning)
        (await whyIsNodeRunning).default();
    else
        console.log("Set TRACE_ACTIVE_HANDLES=1 at startup to list active handles.");
    console.log("\nProcess state:", ProcessLifecycle.state);
});
class SystemdLifecycle {
    static writeData(data) {
        const socketPath = process.env.NOTIFY_SOCKET;
        if (!socketPath)
            return Promise.resolve();
        const buf = Buffer.from(data);
        console.log("Systemd notify socket path:", socketPath, "-", buf.length, "bytes");
        return new Promise((res, rej) => {
            new node_unix_socket_1.DgramSocket().sendTo(buf, 0, buf.length, socketPath, (err) => {
                if (err)
                    rej(err);
                res();
            });
        });
    }
    static async sendReady() {
        await this.writeData("READY=1");
    }
    static async sendStopping() {
        await this.writeData("STOPPING=1");
    }
    static async setStatus(status) {
        await this.writeData("STATUS=" + status);
    }
}
exports.SystemdLifecycle = SystemdLifecycle;
//# sourceMappingURL=ProcessLifecycle.js.map