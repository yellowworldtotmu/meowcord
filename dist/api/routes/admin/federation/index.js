"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickFederationSettings = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const router = (0, express_1.Router)({ mergeParams: true });
const pickFederationSettings = () => {
    const { federation } = util_1.Config.get();
    return {
        enabled: federation.enabled,
        registryUrl: federation.registry.url,
        registryPublicKey: federation.registry.publicKey,
        announce: federation.announce,
        announceStats: federation.announceStats ?? true,
        allowUnlistedPeers: federation.allowUnlistedPeers,
        peers: [...federation.peers],
        contacts: [...(federation.contacts ?? [])],
        previousIds: [...(federation.previousIds ?? [])],
        verification: federation.discovery.verification,
    };
};
exports.pickFederationSettings = pickFederationSettings;
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Federation settings, this instance's identity, the registry sync and announce state, and peer fetch results",
}), async (req, res) => {
    const id = (0, federation_1.instanceId)();
    const wellKnown = (0, federation_1.wellKnownDocument)();
    const [status, document, peers, contacts] = await Promise.all([
        (0, federation_1.federationStatus)(),
        (0, federation_1.currentDocument)(),
        database_1.FederationPeer.find({ order: { id: "ASC" } }),
        id && !(0, util_1.announceRefusal)(id) ? (0, federation_1.announceContacts)(id) : Promise.resolve([]),
    ]);
    res.json({
        settings: (0, exports.pickFederationSettings)(),
        instance: {
            id,
            url: (0, federation_1.instanceUrl)(),
            public_key: util_1.FederationKey.ready ? util_1.FederationKey.publicKey : null,
            announce_refusal: (0, util_1.announceRefusal)(id),
            contacts,
            listed: !!document?.instances.some((instance) => instance.id === id),
            registry_entry: document?.instances.find((instance) => instance.id === id) ?? null,
            instances_json: wellKnown ? (0, util_1.instancesJsonEntry)(wellKnown, "https://github.com/meowcorded/meowcord") : null,
        },
        status,
        counts: document
            ? {
                instances: document.instances.length,
                discovery: document.discovery.length,
                blocked_instances: document.blocked.instances.length,
                blocked_guilds: document.blocked.guilds.length,
                blocked_users: document.blocked.users.length,
            }
            : null,
        peers: peers.map((peer) => ({
            id: peer.id,
            fetched_at: peer.fetched_at,
            error: peer.error,
            pinned_key: peer.public_key,
            guilds: peer.discovery ? JSON.parse(peer.discovery).length : 0,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map