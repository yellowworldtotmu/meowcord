"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_test_1 = require("node:test");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const ElapsedTime_1 = require("./ElapsedTime");
(0, node_test_1.describe)("ElapsedTime", () => {
    (0, node_test_1.test)("should be able to be initialised", () => {
        const db = new ElapsedTime_1.ElapsedTime(0n);
        strict_1.default.equal(db != null, true);
    });
    (0, node_test_1.test)("should return correct total nanoseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.totalNanoseconds, 1234567890n);
    });
    (0, node_test_1.test)("should return correct total microseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.totalMicroseconds, 1234567);
    });
    (0, node_test_1.test)("should return correct total milliseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.totalMilliseconds, 1234);
    });
    (0, node_test_1.test)("should return correct total seconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(5000000000n);
        strict_1.default.equal(db.totalSeconds, 5);
    });
    (0, node_test_1.test)("should return correct total minutes", () => {
        const db = new ElapsedTime_1.ElapsedTime(300000000000n); // 5 minutes
        strict_1.default.equal(db.totalMinutes, 5);
    });
    (0, node_test_1.test)("should return correct total hours", () => {
        const db = new ElapsedTime_1.ElapsedTime(7200000000000n); // 2 hours
        strict_1.default.equal(db.totalHours, 2);
    });
    (0, node_test_1.test)("should return correct total days", () => {
        const db = new ElapsedTime_1.ElapsedTime(172800000000000n); // 2 days
        strict_1.default.equal(db.totalDays, 2);
    });
    (0, node_test_1.test)("should return correct nanoseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.nanoseconds, 890);
    });
    (0, node_test_1.test)("should return correct microseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.microseconds, 567);
    });
    (0, node_test_1.test)("should return correct milliseconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(1234567890n);
        strict_1.default.equal(db.milliseconds, 234);
    });
    (0, node_test_1.test)("should return correct seconds", () => {
        const db = new ElapsedTime_1.ElapsedTime(5000000000n);
        strict_1.default.equal(db.seconds, 5);
    });
    (0, node_test_1.test)("should return correct minutes", () => {
        const db = new ElapsedTime_1.ElapsedTime(300000000000n); // 5 minutes
        strict_1.default.equal(db.minutes, 5);
    });
    (0, node_test_1.test)("should return correct hours", () => {
        const db = new ElapsedTime_1.ElapsedTime(7200000000000n); // 2 hours
        strict_1.default.equal(db.hours, 2);
    });
    (0, node_test_1.test)("should return correct days", () => {
        const db = new ElapsedTime_1.ElapsedTime(172800000000000n); // 2 days
        strict_1.default.equal(db.days, 2);
    });
});
//# sourceMappingURL=ElapsedTime.test.js.map