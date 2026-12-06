"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GatewayOffloadConfiguration = exports.OffloadConfiguration = void 0;
class OffloadConfiguration {
    gateway = new GatewayOffloadConfiguration();
}
exports.OffloadConfiguration = OffloadConfiguration;
class GatewayOffloadConfiguration {
    guildMembersUrl = null; // op8
    guildSyncUrl = null; // op12
    lazyRequestUrl = null; // op14
    channelStatusesUrl = null; //op36
    channelInfoUrl = null; //op43
}
exports.GatewayOffloadConfiguration = GatewayOffloadConfiguration;
//# sourceMappingURL=OffloadConfiguration.js.map