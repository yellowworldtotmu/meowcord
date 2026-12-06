"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const Monitoring_1 = require("../../../../util/monitoring/Monitoring");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Process memory, event loop delay and HTTP route timings since startup",
}), async (req, res) => {
    const started = performance.now();
    const database = await (0, database_1.getDatabase)()
        ?.query("SELECT 1")
        .then(() => ({ connected: true, round_trip_ms: performance.now() - started }), () => ({ connected: false, round_trip_ms: performance.now() - started }));
    res.set("Cache-Control", "no-store").json({
        ...(await Monitoring_1.Monitoring.snapshot()),
        database: database ?? { connected: false, round_trip_ms: null },
    });
});
exports.default = router;
//# sourceMappingURL=performance.js.map