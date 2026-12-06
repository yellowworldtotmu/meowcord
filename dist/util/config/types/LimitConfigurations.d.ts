import { ApplicationLimits, ChannelLimits, E2eeLimits, GatewayLimits, GlobalRateLimits, GuildLimits, MessageLimits, RateLimits, UserLimits } from "./subconfigurations/limits";
export declare class LimitsConfiguration {
    application: ApplicationLimits;
    user: UserLimits;
    guild: GuildLimits;
    message: MessageLimits;
    channel: ChannelLimits;
    rate: RateLimits;
    absoluteRate: GlobalRateLimits;
    e2ee: E2eeLimits;
    gateway: GatewayLimits;
}
//# sourceMappingURL=LimitConfigurations.d.ts.map