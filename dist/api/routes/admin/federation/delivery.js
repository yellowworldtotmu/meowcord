"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federationEvents_1 = require("@spacebar/api/util/utility/federationEvents");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Event delivery to each other instance: queue length, totals, the last error and whether it is unreachable" }), async (req, res) => {
    const rows = await database_1.FederationDelivery.find({ order: { instance: "ASC" } });
    const live = (0, federationEvents_1.deliveryQueues)();
    const known = new Set(rows.map((row) => row.instance));
    res.json({
        instances: [
            ...rows.map((row) => ({
                instance: row.instance,
                queued: live[row.instance]?.queued ?? 0,
                delivered: Number(row.delivered),
                dropped: Number(row.dropped),
                last_attempt_at: row.last_attempt_at,
                last_success_at: row.last_success_at,
                last_error: row.last_error,
                failing_since: row.failing_since,
                unreachable: !!row.unreachable_at,
            })),
            ...Object.entries(live)
                .filter(([instance]) => !known.has(instance))
                .map(([instance, queue]) => ({
                instance,
                queued: queue.queued,
                delivered: 0,
                dropped: 0,
                last_attempt_at: null,
                last_success_at: null,
                last_error: null,
                failing_since: queue.failing_since ? new Date(queue.failing_since) : null,
                unreachable: false,
            })),
        ],
    });
});
exports.default = router;
//# sourceMappingURL=delivery.js.map