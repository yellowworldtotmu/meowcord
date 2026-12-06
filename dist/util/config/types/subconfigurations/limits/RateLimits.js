"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimits = void 0;
const index_1 = require("./ratelimits/index");
class RateLimits {
    enabled = true;
    ip = {
        count: 500,
        window: 5,
    };
    global = {
        count: 250,
        window: 5,
    };
    error = {
        count: 10000,
        window: 600,
    };
    identify = {
        count: 12,
        bot: 60,
        window: 60,
    };
    routes = new index_1.RouteRateLimit();
}
exports.RateLimits = RateLimits;
//# sourceMappingURL=RateLimits.js.map