"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const adminCounts_1 = require("./adminCounts");
(0, node_test_1.test)("overview requests share one count refresh and expire together", async () => {
    let time = 1000;
    let loads = 0;
    let complete;
    const read = (0, adminCounts_1.cachedAsync)(() => {
        loads++;
        return new Promise((resolve) => {
            complete = resolve;
        });
    }, 30, () => time);
    const pending = Array.from({ length: 100 }, () => read());
    strict_1.default.equal(loads, 1);
    complete(7);
    const results = await Promise.all(pending);
    strict_1.default.ok(results.every((value) => value === results[0]));
    strict_1.default.equal((await read()).value, 7);
    strict_1.default.equal(loads, 1);
    time += 30;
    const next = read();
    strict_1.default.equal(loads, 2);
    complete(8);
    strict_1.default.equal((await next).value, 8);
});
(0, node_test_1.test)("failed count refresh rejects waiting callers and the next request retries", async () => {
    let loads = 0;
    const read = (0, adminCounts_1.cachedAsync)(async () => {
        if (++loads === 1)
            throw new Error("database unavailable");
        return 5;
    }, 30);
    const results = await Promise.allSettled(Array.from({ length: 20 }, () => read()));
    strict_1.default.ok(results.every((value) => value.status === "rejected"));
    strict_1.default.equal(loads, 1);
    strict_1.default.equal((await read()).value, 5);
    strict_1.default.equal(loads, 2);
});
//# sourceMappingURL=adminCounts.test.js.map