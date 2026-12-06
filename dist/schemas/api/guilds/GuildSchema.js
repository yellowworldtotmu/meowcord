"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildMFALevel = exports.GuildHubType = exports.GuildPremiumTier = exports.GuildNsfwLevel = exports.GuildVerificationLevel = void 0;
var GuildVerificationLevel;
(function (GuildVerificationLevel) {
    GuildVerificationLevel[GuildVerificationLevel["NONE"] = 0] = "NONE";
    // Verified email
    GuildVerificationLevel[GuildVerificationLevel["LOW"] = 1] = "LOW";
    // Registered >5min ago
    GuildVerificationLevel[GuildVerificationLevel["MEDIUM"] = 2] = "MEDIUM";
    // Member for >10min
    GuildVerificationLevel[GuildVerificationLevel["HIGH"] = 3] = "HIGH";
    // Verified phone number
    GuildVerificationLevel[GuildVerificationLevel["VERY_HIGH"] = 4] = "VERY_HIGH";
})(GuildVerificationLevel || (exports.GuildVerificationLevel = GuildVerificationLevel = {}));
var GuildNsfwLevel;
(function (GuildNsfwLevel) {
    GuildNsfwLevel[GuildNsfwLevel["DEFAULT"] = 0] = "DEFAULT";
    GuildNsfwLevel[GuildNsfwLevel["EXPLICIT"] = 1] = "EXPLICIT";
    GuildNsfwLevel[GuildNsfwLevel["SAFE"] = 2] = "SAFE";
    GuildNsfwLevel[GuildNsfwLevel["AGE_RESTRICTED"] = 3] = "AGE_RESTRICTED";
})(GuildNsfwLevel || (exports.GuildNsfwLevel = GuildNsfwLevel = {}));
// Unlocked boost perk level
var GuildPremiumTier;
(function (GuildPremiumTier) {
    GuildPremiumTier[GuildPremiumTier["NONE"] = 0] = "NONE";
    GuildPremiumTier[GuildPremiumTier["TIER_1"] = 1] = "TIER_1";
    GuildPremiumTier[GuildPremiumTier["TIER_2"] = 2] = "TIER_2";
    GuildPremiumTier[GuildPremiumTier["TIER_3"] = 3] = "TIER_3";
})(GuildPremiumTier || (exports.GuildPremiumTier = GuildPremiumTier = {}));
var GuildHubType;
(function (GuildHubType) {
    GuildHubType[GuildHubType["DEFAULT"] = 0] = "DEFAULT";
    GuildHubType[GuildHubType["HIGH_SCHOOL"] = 1] = "HIGH_SCHOOL";
    GuildHubType[GuildHubType["COLLEGE"] = 2] = "COLLEGE";
})(GuildHubType || (exports.GuildHubType = GuildHubType = {}));
var GuildMFALevel;
(function (GuildMFALevel) {
    GuildMFALevel[GuildMFALevel["NONE"] = 0] = "NONE";
    GuildMFALevel[GuildMFALevel["ELEVATED"] = 1] = "ELEVATED";
})(GuildMFALevel || (exports.GuildMFALevel = GuildMFALevel = {}));
//# sourceMappingURL=GuildSchema.js.map