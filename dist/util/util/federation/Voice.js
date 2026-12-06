"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.turnSettings = exports.isRelayablePeer = exports.turnSecret = exports.hostVoiceSession = exports.HOST_VOICE_PATH = exports.FEDERATED_VOICE_PATH = exports.FederatedVoice = void 0;
exports.turnCredentials = turnCredentials;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_net_1 = require("node:net");
const hooks = {};
exports.FederatedVoice = {
    connected: new Set(),
    setApplier(apply) {
        hooks.apply = apply;
    },
    setRelay(relay) {
        hooks.relay = relay;
    },
    get canApply() {
        return !!hooks.apply;
    },
    apply(user_id, session_id, body) {
        if (!hooks.apply)
            throw new Error("Voice states can only change in a process that runs the gateway");
        return hooks.apply(user_id, session_id, body);
    },
    relay(user_id, session_id, body) {
        return hooks.relay ? hooks.relay(user_id, session_id, body) : Promise.resolve(false);
    },
    setStreamApplier(apply) {
        hooks.applyStream = apply;
    },
    setStreamRelay(relay) {
        hooks.relayStream = relay;
    },
    applyStream(user_id, session_id, operation, body) {
        if (!hooks.applyStream)
            throw new Error("Streams can only change in a process that runs the gateway");
        return hooks.applyStream(user_id, session_id, operation, body);
    },
    relayStream(user_id, session_id, operation, body) {
        return hooks.relayStream ? hooks.relayStream(user_id, session_id, operation, body) : Promise.resolve(false);
    },
    setRemoteCalls(lookup) {
        hooks.remoteCall = lookup;
    },
    remoteCall(channel_id) {
        return hooks.remoteCall?.(channel_id) ?? null;
    },
};
exports.FEDERATED_VOICE_PATH = "/federated-voice";
exports.HOST_VOICE_PATH = "/federation/v2/voice";
const hostVoiceSession = (sessionId) => node_crypto_1.default.createHash("sha256").update(`meowcord-voice:${sessionId}`).digest("hex").slice(0, 32);
exports.hostVoiceSession = hostVoiceSession;
let generatedSecret;
const turnSecret = () => process.env.TURN_SECRET || (generatedSecret ??= node_crypto_1.default.randomBytes(32).toString("base64url"));
exports.turnSecret = turnSecret;
const reservedV4 = new node_net_1.BlockList();
for (const [network, prefix] of [
    ["0.0.0.0", 8],
    ["10.0.0.0", 8],
    ["100.64.0.0", 10],
    ["127.0.0.0", 8],
    ["169.254.0.0", 16],
    ["172.16.0.0", 12],
    ["192.0.0.0", 24],
    ["192.168.0.0", 16],
    ["198.18.0.0", 15],
    ["224.0.0.0", 3],
])
    reservedV4.addSubnet(network, prefix, "ipv4");
const isRelayablePeer = (peer, allowPrivate = false) => (0, node_net_1.isIP)(peer) === 4 && (allowPrivate || !reservedV4.check(peer, "ipv4"));
exports.isRelayablePeer = isRelayablePeer;
const turnSettings = (env = process.env) => {
    const port = env.TURN_PORT === undefined || env.TURN_PORT === "" ? 3478 : Number(env.TURN_PORT);
    const host = (env.TURN_PUBLIC_IP || env.WRTC_PUBLIC_IP || "127.0.0.1").trim();
    const ttl = env.TURN_CREDENTIAL_TTL ? Number(env.TURN_CREDENTIAL_TTL) : 12 * 60 * 60;
    const shared = !!env.TURN_SECRET || !!env.PION_SFU_BIN;
    const enabled = Number.isInteger(port) && port > 0 && port <= 65535 && shared && !!host;
    const allowPrivatePeers = env.TURN_ALLOW_PRIVATE_PEERS === "1" || env.TURN_ALLOW_PRIVATE_PEERS === "true";
    return { enabled, port, host, allowPrivatePeers, ttl: Number.isFinite(ttl) && ttl >= 60 ? Math.floor(ttl) : 12 * 60 * 60 };
};
exports.turnSettings = turnSettings;
function turnCredentials(peer, options = {}) {
    const settings = (0, exports.turnSettings)(options.env);
    if (!settings.enabled || !(0, exports.isRelayablePeer)(peer, settings.allowPrivatePeers))
        return null;
    const expires_at = Math.floor((options.now ?? Date.now()) / 1000) + settings.ttl;
    const username = `${expires_at}:${peer}:${node_crypto_1.default.randomBytes(6).toString("hex")}`;
    const credential = node_crypto_1.default
        .createHmac("sha1", options.secret ?? (0, exports.turnSecret)())
        .update(username)
        .digest("base64");
    const host = (0, node_net_1.isIP)(settings.host) === 6 ? `[${settings.host}]` : settings.host;
    return { urls: [`turn:${host}:${settings.port}?transport=udp`, `turn:${host}:${settings.port}?transport=tcp`], username, credential, expires_at };
}
//# sourceMappingURL=Voice.js.map