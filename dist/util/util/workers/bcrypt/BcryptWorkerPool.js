"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BcryptWorkerPool = void 0;
const tslib_1 = require("tslib");
const node_worker_threads_1 = require("node:worker_threads");
const ProcessLifecycle_1 = require("../../ProcessLifecycle");
const Stopwatch_1 = require("../../../../extensions/Stopwatch");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
class BcryptWorkerPool {
    static _workers = [];
    static _idx = 0;
    static async Init(count = 2) {
        for (let i = 0; i < count; i++) {
            const sw = Stopwatch_1.Stopwatch.startNew();
            const w = new BcryptWorker();
            await w.Init();
            this._workers.push(w);
            console.log("[BcryptWorkerPool] Started worker", i, "of", count, "in", sw.elapsed().toString());
        }
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", async () => {
            for (const woKey of this._workers) {
                await woKey.terminate();
                console.log("[BcryptWorkerPool] Terminated worker", this._workers.indexOf(woKey), "of", this._workers.length);
            }
        });
    }
    static GetBcryptWorker() {
        return this._workers[this._idx++ % this._workers.length];
    }
}
exports.BcryptWorkerPool = BcryptWorkerPool;
class BcryptWorker {
    worker;
    async Init() {
        this.worker = await new Promise((res, rej) => {
            const w = new node_worker_threads_1.Worker(__filename, {});
            w.once("online", () => {
                console.log("[BcryptWorker] Worker", w.threadId, "is online!");
                res(w);
            });
            w.on("error", rej);
            w.on("exit", (exitCode) => console.log("[BcryptWorker] Worker", w.threadId, "exited with code", exitCode));
        });
    }
    async terminate() {
        await this.worker.terminate();
    }
    async hashPassword(password, rounds) {
        const requestId = Math.random().toString(36).substring(2);
        return new Promise((res) => {
            const sw = Stopwatch_1.Stopwatch.startNew();
            const handler = (msg) => {
                if (msg.type == "hash" && msg.requestId === requestId) {
                    res(msg.password);
                    this.worker.off("message", handler);
                    if (sw.elapsed().totalMilliseconds > 5000)
                        console.log("[BcryptWorker] Got slow response to hashPassword in", sw.elapsed().toString());
                }
            };
            this.worker.on("message", handler);
            this.worker.postMessage({ type: "hash", password, rounds, requestId });
        });
    }
}
//region Worker implementation
if (!node_worker_threads_1.isMainThread) {
    node_worker_threads_1.parentPort.on("message", async (msg) => {
        // console.log("[BcryptWorker] Received", msg.type, "message");
        switch (msg.type) {
            case "hash":
                node_worker_threads_1.parentPort?.postMessage({
                    type: "hash",
                    requestId: msg.requestId,
                    rounds: msg.rounds,
                    password: await bcrypt_1.default.hash(msg.password, msg.rounds),
                });
                break;
            case "verify":
                node_worker_threads_1.parentPort?.postMessage({
                    type: "hash",
                    requestId: msg.requestId,
                    rounds: msg.rounds,
                    password: await bcrypt_1.default.hash(msg.password, msg.rounds),
                });
                break;
            default:
                console.error("[BcryptWorker] Unknown message type:", msg.type);
        }
    });
}
//endregion
//# sourceMappingURL=BcryptWorkerPool.js.map