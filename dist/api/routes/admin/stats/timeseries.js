"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const HTTPError_1 = require("lambert-server/HTTPError");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const adminTimeseries_1 = require("@spacebar/api/util/utility/adminTimeseries");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "One metric over the last 24 hours in hourly buckets, or the last 7, 30 or 90 days in daily buckets, with empty buckets filled with zero and the total of the window before it. Results are cached for 60 seconds per metric, range and offset.",
    query: {
        metric: { type: "string", required: true },
        range: { type: "string", required: false },
        utc_offset: { type: "number", required: false },
    },
}), async (req, res) => {
    if (!req.rights.any([...util_1.ADMIN_PANEL_RIGHTS]))
        throw new HTTPError_1.HTTPError("This account does not have admin access", 403);
    const { metric, range, utcOffset } = (0, adminTimeseries_1.parseTimeseriesQuery)(req.query);
    if (!(0, adminTimeseries_1.canReadMetric)(req.rights, metric))
        throw new HTTPError_1.HTTPError("This account can't read this metric", 403);
    const result = await (0, adminTimeseries_1.cachedTimeseries)(metric, range, utcOffset);
    res.json({ ...result.value, sampled_at: result.sampled_at, refresh_seconds: adminTimeseries_1.TIMESERIES_TTL_MS / 1000 });
});
exports.default = router;
//# sourceMappingURL=timeseries.js.map