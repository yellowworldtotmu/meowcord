"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_test_1 = require("node:test");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const Timespan_1 = require("./Timespan");
(0, node_test_1.describe)("TimeSpan", () => {
    (0, node_test_1.test)("should be able to be initialised", () => {
        const db = new Timespan_1.TimeSpan();
        strict_1.default.equal(db != null, true);
    });
    (0, node_test_1.test)("should be able to be initialised with start and end", () => {
        const now = Date.now();
        const later = now + 5000;
        const ts = new Timespan_1.TimeSpan(now, later);
        strict_1.default.equal(ts.start, now);
        strict_1.default.equal(ts.end, later);
    });
    (0, node_test_1.test)("should be able to be initialised with start and end (fromDates static method)", () => {
        const now = Date.now();
        const later = now + 5000;
        const ts = Timespan_1.TimeSpan.fromDates(now, later);
        strict_1.default.equal(ts.start, now);
        strict_1.default.equal(ts.end, later);
    });
    (0, node_test_1.test)("should throw error if start is greater than end", () => {
        strict_1.default.throws(() => {
            new Timespan_1.TimeSpan(2000, 1000);
        }, /Start time must be less than or equal to end time./);
    });
    (0, node_test_1.test)("should be able to return zero", () => {
        const ts = new Timespan_1.TimeSpan();
        strict_1.default.equal(ts.totalMillis, 0);
    });
    (0, node_test_1.test)("should be able to return timespan from milliseconds", () => {
        const ts = Timespan_1.TimeSpan.fromMillis(1000);
        strict_1.default.equal(ts.totalMillis, 1000);
        strict_1.default.equal(ts.totalSeconds, 1);
    });
    (0, node_test_1.test)("should be able to return timespan from seconds", () => {
        const ts = Timespan_1.TimeSpan.fromSeconds(60);
        strict_1.default.equal(ts.totalMillis, 60000);
        strict_1.default.equal(ts.totalSeconds, 60);
        strict_1.default.equal(ts.totalMinutes, 1);
        strict_1.default.equal(ts.minutes, 1);
        strict_1.default.equal(ts.hours, 0);
        strict_1.default.equal(ts.days, 0);
    });
    (0, node_test_1.test)("should be pure", () => {
        const count = 10;
        const timestamps = [];
        for (let i = 0; i < count; i++) {
            timestamps.push(Timespan_1.TimeSpan.fromMillis(8972347984));
            for (const ts2 of timestamps) {
                strict_1.default.equal(ts2.totalMillis, 8972347984);
                strict_1.default.equal(ts2.totalSeconds, 8972347);
                strict_1.default.equal(ts2.totalMinutes, 149539);
                strict_1.default.equal(ts2.totalHours, 2492);
                strict_1.default.equal(ts2.totalDays, 103);
                strict_1.default.equal(ts2.totalWeeks, 14);
                strict_1.default.equal(ts2.totalMonths, 3);
                strict_1.default.equal(ts2.totalYears, 0);
                strict_1.default.equal(ts2.millis, 984);
                strict_1.default.equal(ts2.seconds, 7);
                strict_1.default.equal(ts2.minutes, 19);
                strict_1.default.equal(ts2.hours, 20);
                strict_1.default.equal(ts2.days, 12);
                strict_1.default.equal(ts2.weekDays, 5);
                strict_1.default.equal(ts2.weeks, 1);
                strict_1.default.equal(ts2.months, 3);
                strict_1.default.equal(ts2.years, 0);
            }
        }
    });
    (0, node_test_1.test)("should be able to stringify", () => {
        const ts = Timespan_1.TimeSpan.fromMillis(8972347984);
        strict_1.default.equal(ts.toString(), "3 months, 1 weeks, 5 days, 20 hours, 19 minutes, 7 seconds, 984 milliseconds");
        strict_1.default.equal(ts.toString(true), "3 months, 1 weeks, 5 days, 20 hours, 19 minutes, 7 seconds, 984 milliseconds");
        strict_1.default.equal(ts.toString(true, false), "3 months, 1 weeks, 5 days, 20 hours, 19 minutes, 7 seconds");
        strict_1.default.equal(ts.toString(false), "3 months, 12 days, 20 hours, 19 minutes, 7 seconds, 984 milliseconds");
        strict_1.default.equal(ts.toString(false, false), "3 months, 12 days, 20 hours, 19 minutes, 7 seconds");
    });
    (0, node_test_1.test)("should be able to shortStringify", () => {
        const ts = Timespan_1.TimeSpan.fromMillis(8972347984);
        strict_1.default.equal(ts.toShortString(), "3mo1w5d20h19m7s984ms");
        strict_1.default.equal(ts.toShortString(true), "3mo1w5d20h19m7s984ms");
        strict_1.default.equal(ts.toShortString(true, false), "3mo1w5d20h19m7s");
        strict_1.default.equal(ts.toShortString(false), "3mo12d20h19m7s984ms");
        strict_1.default.equal(ts.toShortString(false, false), "3mo12d20h19m7s");
    });
    (0, node_test_1.test)("should be able to shortStringify with spaces", () => {
        const ts = Timespan_1.TimeSpan.fromMillis(8972347984);
        strict_1.default.equal(ts.toShortString(undefined, undefined, true), "3mo 1w 5d 20h 19m 7s 984ms");
        strict_1.default.equal(ts.toShortString(true, undefined, true), "3mo 1w 5d 20h 19m 7s 984ms");
        strict_1.default.equal(ts.toShortString(true, false, true), "3mo 1w 5d 20h 19m 7s");
        strict_1.default.equal(ts.toShortString(false, undefined, true), "3mo 12d 20h 19m 7s 984ms");
        strict_1.default.equal(ts.toShortString(false, false, true), "3mo 12d 20h 19m 7s");
    });
    (0, node_test_1.test)("should be able to return start date", () => {
        const now = Date.now();
        const later = now + 5000;
        const ts = new Timespan_1.TimeSpan(now, later);
        strict_1.default.equal(ts.startDate.getTime(), now);
    });
    (0, node_test_1.test)("should be able to return end date", () => {
        const now = Date.now();
        const later = now + 5000;
        const ts = new Timespan_1.TimeSpan(now, later);
        strict_1.default.equal(ts.endDate.getTime(), later);
    });
});
//# sourceMappingURL=Timespan.test.js.map