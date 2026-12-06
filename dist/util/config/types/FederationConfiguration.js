"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FederationConfiguration = exports.FederationLimitsConfiguration = exports.FederationMediaConfiguration = exports.FederationDiscoveryConfiguration = exports.FederationRegistryConfiguration = void 0;
class FederationRegistryConfiguration {
    url = "https://meowcord-registry.tiag.workers.dev";
    publicKey = "f0jm9Szfa52pkT0nWkeZK4D1wa3NUZ9hceWaFQLZYrk";
}
exports.FederationRegistryConfiguration = FederationRegistryConfiguration;
class FederationDiscoveryConfiguration {
    verification = "registry";
}
exports.FederationDiscoveryConfiguration = FederationDiscoveryConfiguration;
class FederationMediaConfiguration {
    cacheSize = 64 * 1024 * 1024;
    maxFileSize = 50 * 1024 * 1024;
    cacheSeconds = 60 * 60;
    requestsPerMinute = 600;
}
exports.FederationMediaConfiguration = FederationMediaConfiguration;
class FederationLimitsConfiguration {
    objectsPerInstance = 200_000;
    shadowsPerInstance = 50_000;
    guildsPerInstance = 500;
    inboxEventsPerInstance = 200_000;
    newObjectsPerRequest = 10_000;
}
exports.FederationLimitsConfiguration = FederationLimitsConfiguration;
class FederationConfiguration {
    enabled = true;
    registry = new FederationRegistryConfiguration();
    announce = true;
    announceStats = true;
    allowUnlistedPeers = false;
    peers = [];
    contacts = [];
    previousIds = [];
    discovery = new FederationDiscoveryConfiguration();
    media = new FederationMediaConfiguration();
    limits = new FederationLimitsConfiguration();
}
exports.FederationConfiguration = FederationConfiguration;
//# sourceMappingURL=FederationConfiguration.js.map