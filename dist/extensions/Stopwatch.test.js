"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_test_1 = require("node:test");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const Stopwatch_1 = require("./Stopwatch");
(0, node_test_1.describe)("Stopwatch", () => {
    (0, node_test_1.test)("should be able to be initialised", () => {
        const sw = new Stopwatch_1.Stopwatch();
        strict_1.default.equal(sw != null, true);
    });
    (0, node_test_1.test)("should measure elapsed time", async () => {
        const sw = Stopwatch_1.Stopwatch.startNew();
        await new Promise((resolve) => void setTimeout(resolve, 101));
        sw.stop();
        const elapsed = sw.elapsed();
        (0, strict_1.default)(elapsed.totalMilliseconds >= 100, `Elapsed time was ${elapsed.totalMilliseconds} ms`);
    });
    (0, node_test_1.test)("should reset correctly", async () => {
        const sw = Stopwatch_1.Stopwatch.startNew();
        await new Promise((resolve) => void setTimeout(resolve, 101));
        sw.stop();
        let elapsed = sw.elapsed();
        (0, strict_1.default)(elapsed.totalMilliseconds >= 100, `Elapsed time was ${elapsed.totalMilliseconds} ms`);
        sw.reset();
        await new Promise((resolve) => void setTimeout(resolve, 50));
        sw.stop();
        elapsed = sw.elapsed();
        (0, strict_1.default)(elapsed.totalMilliseconds >= 49 && elapsed.totalMilliseconds < 100, `Elapsed time after reset was ${elapsed.totalMilliseconds} ms`);
    });
    (0, node_test_1.test)("getElapsedAndReset should work correctly", async () => {
        const sw = Stopwatch_1.Stopwatch.startNew();
        await new Promise((resolve) => void setTimeout(resolve, 101));
        sw.stop();
        let elapsed = sw.getElapsedAndReset();
        (0, strict_1.default)(elapsed.totalMilliseconds >= 100, `Elapsed time was ${elapsed.totalMilliseconds} ms`);
        await new Promise((resolve) => void setTimeout(resolve, 50));
        sw.stop();
        elapsed = sw.elapsed();
        (0, strict_1.default)(elapsed.totalMilliseconds >= 50 && elapsed.totalMilliseconds < 100, `Elapsed time after getElapsedAndReset was ${elapsed.totalMilliseconds} ms`);
    });
    (0, node_test_1.test)("timePromise should measure promise execution time", async () => {
        const { result, elapsed } = await (0, Stopwatch_1.timePromise)(async () => {
            await new Promise((resolve) => void setTimeout(resolve, 101));
            return 42;
        });
        strict_1.default.equal(result, 42);
        (0, strict_1.default)(elapsed.totalMilliseconds >= 100, `Elapsed time was ${elapsed.totalMilliseconds} ms`);
    });
});
//# sourceMappingURL=Stopwatch.test.js.map