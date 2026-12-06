declare const router: import("express-serve-static-core").Router;
export declare const pickFederationSettings: () => {
    enabled: boolean;
    registryUrl: string;
    registryPublicKey: string;
    announce: boolean;
    announceStats: boolean;
    allowUnlistedPeers: boolean;
    peers: string[];
    contacts: string[];
    previousIds: string[];
    verification: "instance" | "registry";
};
export default router;
//# sourceMappingURL=index.d.ts.map