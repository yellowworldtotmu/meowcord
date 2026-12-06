"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildConfiguration = void 0;
const subconfigurations_1 = require("./subconfigurations");
class GuildConfiguration {
    discovery = new subconfigurations_1.DiscoveryConfiguration();
    autoJoin = new subconfigurations_1.AutoJoinConfiguration();
    defaultFeatures = [];
    publicThreadsInvitable = false;
    safety = new subconfigurations_1.SafetyConfiguration();
}
exports.GuildConfiguration = GuildConfiguration;
//# sourceMappingURL=GuildConfiguration.js.map