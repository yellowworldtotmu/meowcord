import { Snowflake } from "../../Identifiers";
export interface GuildAvailableSchema {
    id: Snowflake;
    available: boolean;
}
export interface IntegrationGuild {
    id: Snowflake;
    name: string;
    icon: string | null;
}
export declare enum GuildVerificationLevel {
    NONE = 0,
    LOW = 1,
    MEDIUM = 2,
    HIGH = 3,
    VERY_HIGH = 4
}
export declare enum GuildNsfwLevel {
    DEFAULT = 0,
    EXPLICIT = 1,
    SAFE = 2,
    AGE_RESTRICTED = 3
}
export declare enum GuildPremiumTier {
    NONE = 0,
    TIER_1 = 1,
    TIER_2 = 2,
    TIER_3 = 3
}
export declare enum GuildHubType {
    DEFAULT = 0,
    HIGH_SCHOOL = 1,
    COLLEGE = 2
}
export declare enum GuildMFALevel {
    NONE = 0,
    ELEVATED = 1
}
export interface GuildMfaSchema {
    level: GuildMFALevel;
}
export interface GuildMfaResponse {
    level: GuildMFALevel;
}
//# sourceMappingURL=GuildSchema.d.ts.map