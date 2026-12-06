"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_worker_threads_1 = require("node:worker_threads");
const automodRegexMatch_1 = require("./automodRegexMatch");
node_worker_threads_1.parentPort?.on("message", ({ content, patterns }) => {
    node_worker_threads_1.parentPort?.postMessage((0, automodRegexMatch_1.matchRegexPatterns)(content, patterns));
});
//# sourceMappingURL=automodRegexWorker.js.map