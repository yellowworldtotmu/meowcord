export declare class FederationRegistryConfiguration {
    url: string;
    publicKey: string;
}
export declare class FederationDiscoveryConfiguration {
    verification: "registry" | "instance";
}
export declare class FederationMediaConfiguration {
    cacheSize: number;
    maxFileSize: number;
    cacheSeconds: number;
    requestsPerMinute: number;
}
export declare class FederationLimitsConfiguration {
    objectsPerInstance: number;
    shadowsPerInstance: number;
    guildsPerInstance: number;
    inboxEventsPerInstance: number;
    newObjectsPerRequest: number;
}
export declare class FederationConfiguration {
    enabled: boolean;
    registry: FederationRegistryConfiguration;
    announce: boolean;
    announceStats: boolean;
    allowUnlistedPeers: boolean;
    peers: string[];
    contacts: string[];
    previousIds: string[];
    discovery: FederationDiscoveryConfiguration;
    media: FederationMediaConfiguration;
    limits: FederationLimitsConfiguration;
}
//# sourceMappingURL=FederationConfiguration.d.ts.map