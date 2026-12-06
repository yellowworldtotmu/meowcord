"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stopwatch = void 0;
exports.timePromise = timePromise;
exports.timeFunction = timeFunction;
// Inspired by the dotnet Stopwatch class
// Provides a simple interface to get elapsed time in high resolution
const ElapsedTime_1 = require("./ElapsedTime");
class Stopwatch {
    startTime;
    endTime = null;
    static startNew() {
        const stopwatch = new Stopwatch();
        stopwatch.start();
        return stopwatch;
    }
    start() {
        this.startTime = process.hrtime.bigint();
        this.endTime = null;
    }
    reset() {
        this.startTime = process.hrtime.bigint();
        this.endTime = null;
    }
    stop() {
        this.endTime = process.hrtime.bigint();
    }
    elapsed() {
        return new ElapsedTime_1.ElapsedTime((this.endTime ?? process.hrtime.bigint()) - this.startTime);
    }
    getElapsedAndReset() {
        const elapsed = this.elapsed();
        this.reset();
        return elapsed;
    }
}
exports.Stopwatch = Stopwatch;
async function timePromise(fn) {
    const stopwatch = Stopwatch.startNew();
    const result = await fn();
    const elapsed = stopwatch.elapsed();
    return { result, elapsed };
}
function timeFunction(fn) {
    const stopwatch = Stopwatch.startNew();
    const result = fn();
    const elapsed = stopwatch.elapsed();
    return { result, elapsed };
}
//# sourceMappingURL=Stopwatch.js.map