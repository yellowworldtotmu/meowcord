"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_worker_threads_1 = require("node:worker_threads");
node_worker_threads_1.parentPort?.on("message", (message) => {
    try {
        if (message.type === "serialize") {
            const result = JSON.stringify(message.value);
            node_worker_threads_1.parentPort?.postMessage({ id: message.id, result });
        }
        else if (message.type === "deserialize") {
            const result = JSON.parse(message.json);
            node_worker_threads_1.parentPort?.postMessage({ id: message.id, result });
        }
        else
            throw new Error("Unknown JSON operation");
    }
    catch (error) {
        node_worker_threads_1.parentPort?.postMessage({ id: message.id, error: error.message });
    }
});
//# sourceMappingURL=jsonWorker.js.map