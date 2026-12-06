"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscoveryConfiguration = void 0;
class DiscoveryConfiguration {
    showAllGuilds = false;
    useRecommendation = false; // TODO: Recommendation, privacy concern?
    offset = 0;
    limit = 24;
    // Discord lists the servers you're in too; hiding them means whoever adds a server never sees it in Discovery
    hideJoinedGuilds = false;
}
exports.DiscoveryConfiguration = DiscoveryConfiguration;
//# sourceMappingURL=Discovery.js.map