"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Monitoring = void 0;
const tslib_1 = require("tslib");
const node_perf_hooks_1 = require("node:perf_hooks");
const client = tslib_1.__importStar(require("prom-client"));
class Monitoring {
    static isInitialised = false;
    static eventLoop;
    static async snapshot() {
        const metric = client.register.getSingleMetric("spacebar_http_duration");
        const values = (await metric?.get())?.values ?? [];
        const routes = new Map();
        for (const value of values) {
            const labels = value.labels;
            const key = `${labels.method} ${labels.path}`;
            if (!routes.has(key))
                routes.set(key, {
                    path: String(labels.path),
                    method: String(labels.method),
                    requests: 0,
                    errors: 0,
                    limited: 0,
                    seconds: 0,
                });
            const row = routes.get(key);
            if (value.metricName?.endsWith("_count")) {
                row.requests += value.value;
                if (Number(labels.status_code) >= 500)
                    row.errors += value.value;
                if (Number(labels.status_code) === 429)
                    row.limited += value.value;
            }
            if (value.metricName?.endsWith("_sum"))
                row.seconds += value.value;
        }
        const delay = (value) => (Number.isFinite(value) ? value / 1e6 : 0);
        return {
            sampled_at: new Date().toISOString(),
            scope: "This API process, since startup",
            node: process.version,
            uptime_seconds: process.uptime(),
            memory: process.memoryUsage(),
            cpu_seconds: (() => {
                try {
                    return Object.fromEntries(Object.entries(process.cpuUsage()).map(([key, value]) => [key, value / 1e6]));
                }
                catch {
                    return null;
                }
            })(),
            event_loop: {
                mean_ms: delay(this.eventLoop?.mean ?? 0),
                p95_ms: delay(this.eventLoop?.percentile(95) ?? 0),
                p99_ms: delay(this.eventLoop?.percentile(99) ?? 0),
                max_ms: delay(this.eventLoop?.max ?? 0),
            },
            requests: [...routes.values()].reduce((n, row) => n + row.requests, 0),
            errors: [...routes.values()].reduce((n, row) => n + row.errors, 0),
            rate_limited: [...routes.values()].reduce((n, row) => n + row.limited, 0),
            routes: [...routes.values()]
                .filter((row) => row.requests > 0)
                .map((row) => ({ ...row, mean_ms: (row.seconds * 1000) / row.requests }))
                .sort((a, b) => b.mean_ms - a.mean_ms)
                .slice(0, 50),
        };
    }
    static async init() {
        if (Monitoring.isInitialised)
            return;
        console.log("[Monitoring] Initialising prometheus metrics");
        client.collectDefaultMetrics({ prefix: "spacebar_" });
        this.eventLoop = (0, node_perf_hooks_1.monitorEventLoopDelay)({ resolution: 20 });
        this.eventLoop.enable();
        Monitoring.isInitialised = true;
    }
    static attachMetric(name, metric) {
        const existingMetric = client.register.getSingleMetric(name);
        // TODO: is there any way to *ensure* the metric is T? We're assuming that there's no conflicting definitions across the app...
        if (existingMetric)
            return existingMetric;
        client.register.registerMetric(metric);
        return metric;
    }
    static attached = new WeakSet();
    static attach(app) {
        if (Monitoring.attached.has(app))
            return;
        Monitoring.attached.add(app);
        const http_request_total = this.attachMetric("spacebar_http_request_total", new client.Counter({
            name: "spacebar_http_request_total",
            help: "The total number of HTTP requests received",
            labelNames: ["path", "method", "status_code"],
            registers: [],
        }));
        const http_response_rate_histogram = this.attachMetric("spacebar_http_duration", new client.Histogram({
            name: "spacebar_http_duration",
            labelNames: ["path", "method", "status_code"],
            help: "The duration of HTTP requests in seconds",
            buckets: [0.0, 0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 10],
            registers: [],
        }));
        app.use((req, res, next) => {
            const endTimer = http_response_rate_histogram.startTimer();
            res.on("finish", () => {
                const path = req.route?.path ? (res.locals.lambertRouteBase ?? req.baseUrl ?? "") + req.route.path : req.method === "OPTIONS" ? "" : "unrouted";
                endTimer({ method: req.method, path, status_code: res.statusCode });
                // OPTIONS requests don't set path due to not being routed... discard unhandled ones
                if (!path && req.method === "OPTIONS")
                    return;
                http_request_total.inc({ method: req.method, path, status_code: res.statusCode });
            });
            next();
        });
        app.get("/metrics", async (req, res) => {
            res.setHeader("Content-Type", client.register.contentType);
            const metrics = await client.register.metrics();
            res.send(metrics);
        });
    }
    static async handleRawRequest(req, res) {
        const metrics = await client.register.metrics();
        res.setHeader("Content-Type", client.register.contentType).writeHead(200).end(metrics);
    }
}
exports.Monitoring = Monitoring;
//# sourceMappingURL=Monitoring.js.map