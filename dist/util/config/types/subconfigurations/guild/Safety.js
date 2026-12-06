"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SafetyConfiguration = void 0;
class SafetyConfiguration {
    harmfulLinkDomains = [];
    raidJoinThreshold = 15;
    raidJoinWindowSeconds = 120;
    raidNewAccountJoinThreshold = 8;
    raidNewAccountHours = 24;
    raidInviteJoinThreshold = 10;
    raidPauseInvitesMinutes = 60;
    dmRaidThreshold = 10;
    dmRaidWindowSeconds = 300;
    dmRaidPauseDmsMinutes = 60;
    mentionRaidThreshold = 3;
    mentionRaidWindowSeconds = 300;
}
exports.SafetyConfiguration = SafetyConfiguration;
//# sourceMappingURL=Safety.js.map