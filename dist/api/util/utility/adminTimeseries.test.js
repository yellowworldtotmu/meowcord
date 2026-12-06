"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const Rights_1 = require("@spacebar/util/util/Rights");
const adminTimeseries_1 = require("./adminTimeseries");
const NOW = Date.parse("2026-10-13T15:42:10.000Z");
(0, node_test_1.test)("24 hour range has 24 hourly buckets ending with the current hour", () => {
    const window = (0, adminTimeseries_1.timeseriesWindow)("24h", NOW);
    strict_1.default.equal(window.bucket, "hour");
    strict_1.default.equal(window.buckets, 24);
    const starts = (0, adminTimeseries_1.bucketStarts)(window);
    strict_1.default.equal(starts.length, 24);
    strict_1.default.equal(starts[0], "2026-10-12T16:00:00.000Z");
    strict_1.default.equal(starts[23], "2026-10-13T15:00:00.000Z");
    strict_1.default.equal(window.end, NOW);
    strict_1.default.equal(window.previousStart, Date.parse("2026-10-11T16:00:00.000Z"));
    strict_1.default.equal(window.previousEnd, NOW - 24 * 60 * 60 * 1000);
});
(0, node_test_1.test)("day ranges bucket by day and end with today", () => {
    for (const [range, days] of [
        ["7d", 7],
        ["30d", 30],
        ["90d", 90],
    ]) {
        const window = (0, adminTimeseries_1.timeseriesWindow)(range, NOW);
        const starts = (0, adminTimeseries_1.bucketStarts)(window);
        strict_1.default.equal(window.bucket, "day");
        strict_1.default.equal(starts.length, days);
        strict_1.default.equal(starts.at(-1), "2026-10-13T00:00:00.000Z");
        strict_1.default.equal(Date.parse(starts[1]) - Date.parse(starts[0]), 24 * 60 * 60 * 1000);
    }
});
(0, node_test_1.test)("a UTC offset moves day boundaries to local midnight", () => {
    const window = (0, adminTimeseries_1.timeseriesWindow)("7d", NOW, 120);
    strict_1.default.equal((0, adminTimeseries_1.bucketStarts)(window).at(-1), "2026-10-12T22:00:00.000Z");
    const behind = (0, adminTimeseries_1.timeseriesWindow)("7d", Date.parse("2026-10-13T02:00:00.000Z"), -300);
    strict_1.default.equal((0, adminTimeseries_1.bucketStarts)(behind).at(-1), "2026-10-12T05:00:00.000Z");
});
(0, node_test_1.test)("empty buckets are zero and rows outside the window are ignored", () => {
    const window = (0, adminTimeseries_1.timeseriesWindow)("7d", NOW);
    const points = (0, adminTimeseries_1.fillBuckets)(window, [
        { bucket: "0", value: "4" },
        { bucket: 6, value: 2 },
        { bucket: "6", value: "1" },
        { bucket: "7", value: "99" },
        { bucket: "-1", value: "99" },
        { bucket: null, value: "99" },
        { bucket: "2.5", value: "99" },
    ]);
    strict_1.default.deepEqual(points, [4, 0, 0, 0, 0, 0, 3]);
});
(0, node_test_1.test)("the query parser accepts known metrics and ranges and defaults to 7 days", () => {
    strict_1.default.deepEqual((0, adminTimeseries_1.parseTimeseriesQuery)({ metric: "messages" }), { metric: "messages", range: "7d", utcOffset: 0 });
    strict_1.default.deepEqual((0, adminTimeseries_1.parseTimeseriesQuery)({ metric: "accounts", range: "24h", utc_offset: "-330" }), { metric: "accounts", range: "24h", utcOffset: -330 });
});
(0, node_test_1.test)("the query parser rejects unknown metrics, ranges and offsets with 400", () => {
    const rejects = (query, pattern) => strict_1.default.throws(() => (0, adminTimeseries_1.parseTimeseriesQuery)(query), (error) => error.code === 400 && pattern.test(error.message));
    rejects({}, /metric/);
    rejects({ metric: "toString" }, /metric/);
    rejects({ metric: ["messages"] }, /metric/);
    rejects({ metric: "messages", range: "1y" }, /range/);
    rejects({ metric: "messages", range: "__proto__" }, /range/);
    rejects({ metric: "messages", utc_offset: "61" }, /utc_offset/);
    rejects({ metric: "messages", utc_offset: "900" }, /utc_offset/);
    rejects({ metric: "messages", utc_offset: "1e2" }, /utc_offset/);
});
(0, node_test_1.test)("metrics follow the rights of the pages they come from", () => {
    const moderator = new Rights_1.Rights(Rights_1.Rights.FLAGS.VIEW_MODERATION);
    const support = new Rights_1.Rights(Rights_1.Rights.FLAGS.SUPPORT_USERS);
    const operator = new Rights_1.Rights(Rights_1.Rights.FLAGS.OPERATOR);
    const nobody = new Rights_1.Rights(0n);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(moderator, "messages"), true);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(moderator, "reports_opened"), true);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(moderator, "attachment_bytes"), false);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(support, "accounts"), true);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(support, "automod_actions"), false);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(operator, "federation"), true);
    strict_1.default.equal((0, adminTimeseries_1.canReadMetric)(nobody, "messages"), false);
});
//# sourceMappingURL=adminTimeseries.test.js.map