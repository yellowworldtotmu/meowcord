"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_REGEX_WORKERS = exports.REGEX_TIMEOUT_MS = void 0;
exports.matchRegexPatternsWithTimeout = matchRegexPatternsWithTimeout;
const node_path_1 = require("node:path");
const node_worker_threads_1 = require("node:worker_threads");
const automodRegexMatch_1 = require("./automodRegexMatch");
exports.REGEX_TIMEOUT_MS = 250;
exports.MAX_REGEX_WORKERS = 4;
const WORKER_START_TIMEOUT_MS = 10_000;
const idle = [];
const online = new WeakSet();
const queue = [];
let alive = 0;
let workersUnavailable = false;
const workerPath = (0, node_path_1.join)(__dirname, "automodRegexWorker.js");
function dispatch(job, worker) {
    worker.ref();
    const done = (matches, healthy) => {
        clearTimeout(timer);
        worker.off("message", onMessage);
        worker.off("error", onError);
        job.resolve(matches);
        if (healthy) {
            worker.unref();
            idle.push(worker);
        }
        else {
            alive--;
            worker.terminate().catch(() => undefined);
        }
        drain();
    };
    const onMessage = (matches) => done(matches, true);
    const onError = () => done(null, false);
    const expire = () => {
        console.warn(`[AutoMod] a regex rule ran longer than ${exports.REGEX_TIMEOUT_MS} ms and was skipped`);
        done(null, false);
    };
    let timer = setTimeout(expire, online.has(worker) ? exports.REGEX_TIMEOUT_MS : WORKER_START_TIMEOUT_MS);
    if (!online.has(worker))
        worker.once("online", () => {
            clearTimeout(timer);
            timer = setTimeout(expire, exports.REGEX_TIMEOUT_MS);
        });
    worker.on("message", onMessage);
    worker.once("error", onError);
    worker.postMessage({ content: job.content, patterns: job.patterns });
}
function drain() {
    while (queue.length) {
        const worker = idle.pop() ?? spawn();
        if (!worker)
            return;
        dispatch(queue.shift(), worker);
    }
}
function spawn() {
    if (alive >= exports.MAX_REGEX_WORKERS || workersUnavailable)
        return undefined;
    try {
        const worker = new node_worker_threads_1.Worker(workerPath);
        worker.unref();
        alive++;
        worker.once("online", () => online.add(worker));
        worker.once("exit", () => {
            const index = idle.indexOf(worker);
            if (index === -1)
                return;
            idle.splice(index, 1);
            alive--;
        });
        return worker;
    }
    catch {
        workersUnavailable = true;
        return undefined;
    }
}
function matchRegexPatternsWithTimeout(content, patterns) {
    if (!patterns.length || !content)
        return Promise.resolve([]);
    return new Promise((resolve) => {
        queue.push({ content, patterns, resolve });
        drain();
        if (workersUnavailable && queue.length) {
            for (const job of queue.splice(0))
                job.resolve((0, automodRegexMatch_1.matchRegexPatterns)(job.content, job.patterns));
        }
    });
}
//# sourceMappingURL=automodRegex.js.map