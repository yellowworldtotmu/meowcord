"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LimitsConfiguration = void 0;
const limits_1 = require("./subconfigurations/limits");
class LimitsConfiguration {
    application = new limits_1.ApplicationLimits();
    user = new limits_1.UserLimits();
    guild = new limits_1.GuildLimits();
    message = new limits_1.MessageLimits();
    channel = new limits_1.ChannelLimits();
    rate = new limits_1.RateLimits();
    absoluteRate = new limits_1.GlobalRateLimits();
    e2ee = new limits_1.E2eeLimits();
    gateway = new limits_1.GatewayLimits();
}
exports.LimitsConfiguration = LimitsConfiguration;
//# sourceMappingURL=LimitConfigurations.js.map