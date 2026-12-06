"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("@spacebar/api/util/utility/federation");
const federationNetwork_1 = require("@spacebar/api/util/utility/federationNetwork");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminFederationSettingsSchema",
    description: "Change federation settings. The peer list replaces the stored list.",
}), async (req, res) => {
    const body = req.body;
    const { federation } = util_1.Config.get();
    const registryChanged = (body.registryUrl !== undefined && body.registryUrl !== federation.registry.url) ||
        (body.registryPublicKey !== undefined && body.registryPublicKey !== federation.registry.publicKey);
    if (body.registryUrl !== undefined) {
        const url = body.registryUrl.trim().replace(/\/+$/, "");
        if (!/^https?:\/\//.test(url) || !URL.canParse(url))
            throw new HTTPError_1.HTTPError("The registry URL must start with https://", 400);
        federation.registry.url = url;
    }
    if (body.registryPublicKey !== undefined) {
        if (!(0, util_1.isPublicKey)(body.registryPublicKey.trim()))
            throw new HTTPError_1.HTTPError("The registry key must be a 32-byte Ed25519 public key in base64url", 400);
        federation.registry.publicKey = body.registryPublicKey.trim();
    }
    if (body.peers !== undefined) {
        const peers = [
            ...new Set(body.peers
                .map((peer) => peer
                .trim()
                .toLowerCase()
                .replace(/^https?:\/\//, "")
                .replace(/\/.*$/, ""))
                .filter(Boolean)),
        ];
        const invalid = peers.find((peer) => !(0, util_1.isInstanceId)(peer));
        if (invalid)
            throw new HTTPError_1.HTTPError(`"${invalid}" isn't an instance id. Use the host name, with the port when it isn't 443.`, 400);
        federation.peers = peers;
    }
    const contactsChanged = body.contacts !== undefined && body.contacts.join("\n") !== federation.contacts.join("\n");
    if (body.contacts !== undefined) {
        const names = (0, util_1.contactNames)(body.contacts);
        const invalid = body.contacts.map((name) => name.trim().toLowerCase()).find((name) => name && !names.includes(name));
        if (invalid)
            throw new HTTPError_1.HTTPError(`"${invalid}" isn't a username. Use local usernames such as meow, one per line.`, 400);
        const found = names.length
            ? await database_1.User.find({
                where: names.map((username) => ({ username, discriminator: "0", deleted: false, bot: false })),
                select: { username: true, federated_instance: true },
            })
            : [];
        const local = new Set(found.filter((user) => !user.federated_instance).map((user) => user.username));
        const unknown = names.find((name) => !local.has(name));
        if (unknown)
            throw new HTTPError_1.HTTPError(`There is no local account named "${unknown}".`, 400);
        federation.contacts = names;
    }
    const previousChanged = body.previousIds !== undefined && body.previousIds.join("\n") !== (federation.previousIds ?? []).join("\n");
    if (body.previousIds !== undefined) {
        const own = (0, federation_1.instanceId)();
        const wanted = body.previousIds
            .map((id) => id
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, "")
            .replace(/\/.*$/, ""))
            .filter(Boolean);
        const cleaned = (0, util_1.cleanPreviousIds)(wanted, own);
        const invalid = wanted.find((id) => !cleaned.includes(id));
        if (invalid)
            throw new HTTPError_1.HTTPError(`"${invalid}" isn't a previous id of this instance. Use the old host name, with the port when it isn't 443, and not the current one.`, 400);
        federation.previousIds = cleaned;
    }
    if (body.enabled !== undefined)
        federation.enabled = body.enabled;
    if (body.announce !== undefined)
        federation.announce = body.announce;
    if (body.announceStats !== undefined)
        federation.announceStats = body.announceStats;
    if (body.allowUnlistedPeers !== undefined)
        federation.allowUnlistedPeers = body.allowUnlistedPeers;
    if (body.verification !== undefined)
        federation.discovery.verification = body.verification;
    await util_1.Config.set({ federation });
    if (registryChanged)
        await (0, federation_1.resetRegistryState)();
    if (contactsChanged && federation.enabled && federation.announce)
        (0, federation_1.announceSoon)();
    (0, federation_1.invalidateDirectory)();
    (0, federationNetwork_1.invalidateTrust)();
    if (previousChanged)
        (0, federationMoves_1.prepareOwnMoves)()
            .then(() => (0, federationMoves_1.announceOwnMoves)())
            .catch((error) => console.warn("[Federation] Sending the move statements after a settings change failed:", error));
    if (registryChanged || body.enabled || body.peers !== undefined || body.allowUnlistedPeers !== undefined || body.verification !== undefined)
        (0, federation_1.refreshRegistry)().catch((error) => console.warn("[Federation] Refresh after a settings change failed:", error));
    res.json((0, index_1.pickFederationSettings)());
});
exports.default = router;
//# sourceMappingURL=settings.js.map