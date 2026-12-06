"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_test_1 = require("node:test");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const DateBuilder_1 = require("./DateBuilder");
(0, node_test_1.describe)("DateBuilder", () => {
    (0, node_test_1.test)("should be able to be initialised", () => {
        const db = new DateBuilder_1.DateBuilder();
        strict_1.default.equal(db instanceof DateBuilder_1.DateBuilder, true);
    });
    (0, node_test_1.test)("should be able to build current date", () => {
        const before = Date.now();
        const built = new DateBuilder_1.DateBuilder().build().getTime();
        strict_1.default.ok(built >= before && built <= Date.now());
    });
    (0, node_test_1.test)("should be able to build timestamp", () => {
        const date = new Date(2024, 5, 15, 10, 20, 30, 456);
        strict_1.default.equal(new DateBuilder_1.DateBuilder(date).buildTimestamp(), date.getTime());
    });
    (0, node_test_1.test)("should be able to add days", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 0, 1)); // Jan 1, 2024
        db.addDays(30);
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 0); // January
        strict_1.default.equal(built.getDate(), 31); // January has 31 days
    });
    (0, node_test_1.test)("should be able to add months", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 0, 1)); // Jan 31, 2024
        db.addMonths(1);
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 1); // February
    });
    (0, node_test_1.test)("should be able to add years", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2020, 1, 1));
        db.addYears(1);
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2021);
        strict_1.default.equal(built.getMonth(), 1); // February
        strict_1.default.equal(built.getDate(), 1);
    });
    (0, node_test_1.test)("should be able to set date", () => {
        const db = new DateBuilder_1.DateBuilder();
        db.withDate(2022, 12, 25); // Dec 25, 2022
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2022);
        strict_1.default.equal(built.getMonth(), 11); // December
        strict_1.default.equal(built.getDate(), 25);
    });
    (0, node_test_1.test)("should be able to set time", () => {
        const db = new DateBuilder_1.DateBuilder();
        db.withTime(15, 30, 45, 123); // 15:30:45.123
        const built = db.build();
        strict_1.default.equal(built.getHours(), 15);
        strict_1.default.equal(built.getMinutes(), 30);
        strict_1.default.equal(built.getSeconds(), 45);
        strict_1.default.equal(built.getMilliseconds(), 123);
    });
    (0, node_test_1.test)("should be able to set start of day", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 5, 15, 10, 20, 30, 456)); // June 15, 2024, 10:20:30.456
        db.atStartOfDay();
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 5); // June
        strict_1.default.equal(built.getDate(), 15);
        strict_1.default.equal(built.getHours(), 0);
        strict_1.default.equal(built.getMinutes(), 0);
        strict_1.default.equal(built.getSeconds(), 0);
        strict_1.default.equal(built.getMilliseconds(), 0);
    });
    (0, node_test_1.test)("should be able to set end of day", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 5, 15, 10, 20, 30, 456)); // June 15, 2024, 10:20:30.456
        db.atEndOfDay();
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 5); // June
        strict_1.default.equal(built.getDate(), 15);
        strict_1.default.equal(built.getHours(), 23);
        strict_1.default.equal(built.getMinutes(), 59);
        strict_1.default.equal(built.getSeconds(), 59);
        strict_1.default.equal(built.getMilliseconds(), 999);
    });
    (0, node_test_1.test)("should be able to chain methods", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 0, 1)); // Jan 1, 2024
        db.addDays(1).addMonths(1).addYears(1).withTime(12, 0, 0).atEndOfDay();
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2025);
        strict_1.default.equal(built.getMonth(), 1); // March
        strict_1.default.equal(built.getDate(), 2);
        strict_1.default.equal(built.getHours(), 23);
        strict_1.default.equal(built.getMinutes(), 59);
        strict_1.default.equal(built.getSeconds(), 59);
        strict_1.default.equal(built.getMilliseconds(), 999);
    });
    (0, node_test_1.test)("should not mutate original date", () => {
        const original = new Date(2024, 0, 1); // Jan 1, 2024
        const db = new DateBuilder_1.DateBuilder(original);
        db.addDays(10);
        const built = db.build();
        strict_1.default.equal(original.getFullYear(), 2024);
        strict_1.default.equal(original.getMonth(), 0); // January
        strict_1.default.equal(original.getDate(), 1); // Original date should remain unchanged
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 0); // January
        strict_1.default.equal(built.getDate(), 11); // New date should be Jan 11, 2024
    });
    (0, node_test_1.test)("should handle leap years correctly", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2020, 1, 29)); // Feb 29, 2020 (leap year)
        db.addYears(1);
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2021);
        strict_1.default.equal(built.getMonth(), 2); // March
        strict_1.default.equal(built.getDate(), 1); // March 1, 2021 (not a leap year)
    });
    (0, node_test_1.test)("should handle month overflow correctly", () => {
        const db = new DateBuilder_1.DateBuilder(new Date(2024, 0, 31)); // Jan 31, 2024
        db.addDays(1);
        const built = db.build();
        strict_1.default.equal(built.getFullYear(), 2024);
        strict_1.default.equal(built.getMonth(), 1); // February
        strict_1.default.equal(built.getDate(), 1); // Feb 29, 2024 (leap year)
    });
});
//# sourceMappingURL=DateBuilder.test.js.map