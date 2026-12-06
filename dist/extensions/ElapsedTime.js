"use strict";
// Inspired by the dotnet Stopwatch class
// Provides a simple interface to get elapsed time in high resolution
Object.defineProperty(exports, "__esModule", { value: true });
exports.ElapsedTime = void 0;
class ElapsedTime {
    timeNanos;
    constructor(timeNanos) {
        this.timeNanos = timeNanos;
    }
    get totalNanoseconds() {
        return this.timeNanos;
    }
    get totalMicroseconds() {
        return Number(this.timeNanos / 1000n);
    }
    get totalMilliseconds() {
        return Number(this.timeNanos / 1000000n);
    }
    get totalSeconds() {
        return Number(this.timeNanos / 1000000000n);
    }
    get totalMinutes() {
        return this.totalSeconds / 60;
    }
    get totalHours() {
        return this.totalMinutes / 60;
    }
    get totalDays() {
        return this.totalHours / 24;
    }
    get nanoseconds() {
        return Number(this.timeNanos % 1000n);
    }
    get microseconds() {
        return Number(this.timeNanos / 1000n) % 1000;
    }
    get milliseconds() {
        return Number(this.timeNanos / 1000000n) % 1000;
    }
    get seconds() {
        return Number(this.timeNanos / 1000000000n) % 60;
    }
    get minutes() {
        return this.totalMinutes % 60;
    }
    get hours() {
        return this.totalHours % 24;
    }
    get days() {
        return this.totalDays;
    }
    toString() {
        // Format: "DD.HH:MM:SS.mmmuuuNNN", with days being optional
        const daysPart = Math.floor(this.days) > 0 ? `${Math.floor(this.days)}.` : "";
        const hoursPart = Math.floor(this.hours).toString().padStart(2, "0");
        const minutesPart = Math.floor(this.minutes).toString().padStart(2, "0");
        const secondsPart = Math.floor(this.seconds).toString().padStart(2, "0");
        const millisecondsPart = Math.floor(this.milliseconds).toString().padStart(3, "0");
        const microsecondsPart = Math.floor(this.microseconds).toString().padStart(3, "0");
        const nanosecondsPart = Math.floor(this.nanoseconds).toString().padStart(3, "0");
        return `${daysPart}${hoursPart}:${minutesPart}:${secondsPart}.${millisecondsPart}${microsecondsPart}${nanosecondsPart}`;
    }
}
exports.ElapsedTime = ElapsedTime;
//# sourceMappingURL=ElapsedTime.js.map