"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonWorkerPool = void 0;
const tslib_1 = require("tslib");
const node_worker_threads_1 = require("node:worker_threads");
const node_path_1 = require("node:path");
const node_os_1 = tslib_1.__importDefault(require("node:os"));
const EventWork_1 = require("../ipc/EventWork");
const ProcessLifecycle_1 = require("../ProcessLifecycle");
const JsonInput_1 = require("./JsonInput");
const JsonSize_1 = require("./JsonSize");
class JsonWorkerPool {
    static maxPendingRequests = 1024;
    static maxPendingInputBytes = JsonInput_1.maxJsonInputBytes;
    workers = new Set();
    terminating = new Set();
    work = new EventWork_1.EventWork();
    nextId = 0;
    pendingRequests = 0;
    pendingInputBytes = 0;
    registered = false;
    terminationFailed = false;
    closing;
    request(type, value) {
        if (this.closing || this.terminationFailed)
            return Promise.reject(new Error("JSON worker pool is closing"));
        let admitted = false;
        let result;
        this.work.run(() => {
            admitted = true;
            result = this.dispatch(type, value);
            return result.then(() => { }, () => { });
        });
        return admitted ? result : Promise.reject(new Error("JSON worker pool is closing"));
    }
    limit() {
        const configured = process.env.JSON_WORKERS;
        if (configured !== undefined) {
            const count = Number(configured);
            if (!/^[1-9]\d*$/.test(configured) || !Number.isSafeInteger(count) || count > 128)
                throw new Error("JSON_WORKERS must be an integer between 1 and 128");
            return count;
        }
        return Math.max(1, Math.min(128, node_os_1.default.cpus().length));
    }
    select() {
        const limit = this.limit();
        const selected = Array.from(this.workers).sort((first, second) => first.pending.size - second.pending.size)[0];
        if (selected && (!selected.pending.size || this.workers.size >= limit))
            return selected;
        const worker = new node_worker_threads_1.Worker((0, node_path_1.join)(__dirname, "jsonWorker.js"));
        const state = { worker, pending: new Map(), failed: false };
        worker.on("message", (message) => {
            if (!message || typeof message.id !== "number" || !state.pending.has(message.id))
                return;
            if (message.error)
                this.settle(state, message.id, new Error(message.error));
            else
                this.settle(state, message.id, undefined, message.result);
        });
        worker.on("error", () => this.fail(state, new Error("JSON worker failed")));
        worker.once("exit", () => this.fail(state, new Error("JSON worker exited")));
        worker.unref();
        this.workers.add(state);
        return state;
    }
    dispatch(type, value) {
        try {
            if (this.pendingRequests >= JsonWorkerPool.maxPendingRequests)
                throw Object.assign(new Error("JSON worker queue capacity exceeded"), {
                    code: "JSON_QUEUE_FULL",
                });
            const snapshot = type === "serialize" ? structuredClone(value) : value;
            if (this.closing || this.terminationFailed)
                throw new Error("JSON worker pool is closing");
            if (this.pendingRequests >= JsonWorkerPool.maxPendingRequests)
                throw Object.assign(new Error("JSON worker queue capacity exceeded"), {
                    code: "JSON_QUEUE_FULL",
                });
            const bytes = type === "serialize"
                ? (0, JsonSize_1.measureJsonValue)(snapshot, JsonWorkerPool.maxPendingInputBytes - this.pendingInputBytes)
                : typeof value === "string"
                    ? Buffer.byteLength(value)
                    : 0;
            if (bytes > JsonWorkerPool.maxPendingInputBytes - this.pendingInputBytes)
                throw Object.assign(new Error("JSON worker input byte capacity exceeded"), {
                    code: "JSON_QUEUE_FULL",
                });
            const state = this.select();
            if (!this.registered) {
                this.registered = true;
                ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", () => this.close());
            }
            const id = ++this.nextId;
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => this.fail(state, new Error("JSON worker timeout")), 60_000).unref();
                state.pending.set(id, { resolve, reject, timer, bytes });
                this.pendingRequests++;
                this.pendingInputBytes += bytes;
                state.worker.ref();
                try {
                    state.worker.postMessage(type === "serialize" ? { id, type, value: snapshot } : { id, type, json: value });
                }
                catch (error) {
                    this.settle(state, id, error instanceof Error ? error : new Error("JSON request could not be sent"));
                }
            });
        }
        catch (error) {
            return Promise.reject(error instanceof Error ? error : new Error("JSON worker could not start"));
        }
    }
    settle(state, id, error, result) {
        const pending = state.pending.get(id);
        if (!pending)
            return;
        state.pending.delete(id);
        this.pendingRequests--;
        this.pendingInputBytes -= pending.bytes;
        clearTimeout(pending.timer);
        if (!state.pending.size)
            state.worker.unref();
        if (error)
            pending.reject(error);
        else
            pending.resolve(result);
    }
    fail(state, error) {
        if (state.failed)
            return;
        state.failed = true;
        this.workers.delete(state);
        for (const id of state.pending.keys())
            this.settle(state, id, error);
        this.terminate(state);
    }
    terminate(state) {
        const termination = Promise.resolve()
            .then(() => state.worker.terminate())
            .then(() => { }, () => {
            this.terminationFailed = true;
        })
            .finally(() => this.terminating.delete(termination));
        this.terminating.add(termination);
    }
    close() {
        if (this.closing)
            return this.closing;
        this.closing = Promise.resolve().then(async () => {
            await this.work.close();
            for (const state of this.workers) {
                state.failed = true;
                this.terminate(state);
            }
            this.workers.clear();
            while (this.terminating.size)
                await Promise.all(this.terminating);
            if (this.terminationFailed)
                throw new Error("JSON worker termination failed");
        });
        return this.closing;
    }
}
exports.JsonWorkerPool = JsonWorkerPool;
//# sourceMappingURL=JsonWorkerPool.js.map