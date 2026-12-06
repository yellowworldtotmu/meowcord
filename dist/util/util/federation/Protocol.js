"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.instancesJsonEntry = exports.federationTrust = exports.federationTrustDecision = exports.verifyRequest = exports.signedRequestSender = exports.NonceCache = exports.signRequest = exports.signingBase = exports.bodyDigest = exports.FederationRequestError = exports.FEDERATION_HEADERS = exports.NONCE_LIFETIME = exports.SIGNED_REQUEST_WINDOW = exports.buildDirectory = exports.effectivePeers = exports.blockSets = exports.announcePayload = exports.announceStats = exports.MAX_ANNOUNCE_STAT = exports.contactHandles = exports.contactNames = exports.MAX_ANNOUNCE_CONTACTS = exports.parseWellKnown = exports.acceptDiscoveryList = exports.isDocumentLive = exports.acceptRegistryDocument = exports.cleanDiscoveryGuild = exports.cleanDiscoveryRules = exports.cleanDiscoveryWelcome = exports.canonicalId = exports.parseCanonicalId = exports.announceRefusal = exports.isPrivateInstanceId = exports.isInstanceId = exports.splitInstanceId = exports.instanceIdFromUrl = exports.openEnvelope = exports.signEnvelope = exports.rawPublicKey = exports.isPublicKey = exports.publicKeyFromRaw = exports.fromBase64Url = exports.toBase64Url = exports.FederationError = exports.MAX_DISCOVERY_RULES = exports.MAX_WELCOME_CHANNELS = exports.DEFAULT_REGISTRY_PUBLIC_KEY = exports.DEFAULT_REGISTRY_URL = exports.REGISTRY_KEY_ID = exports.FEDERATION_PROTOCOL = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_net_1 = require("node:net");
const DiscoverySearch_1 = require("../DiscoverySearch");
const Moves_1 = require("./Moves");
exports.FEDERATION_PROTOCOL = 2;
exports.REGISTRY_KEY_ID = "registry-1";
exports.DEFAULT_REGISTRY_URL = "https://meowcord-registry.tiag.workers.dev";
exports.DEFAULT_REGISTRY_PUBLIC_KEY = "f0jm9Szfa52pkT0nWkeZK4D1wa3NUZ9hceWaFQLZYrk";
exports.MAX_WELCOME_CHANNELS = 5;
exports.MAX_DISCOVERY_RULES = 16;
class FederationError extends Error {
}
exports.FederationError = FederationError;
const INSTANCE_STATES = ["active", "listed", "suspended", "blocked"];
const REGISTRATION_STATES = ["open", "invite", "approval", "closed"];
const PRIVATE_SUFFIXES = ["localhost", "local", "internal", "lan", "home", "corp", "intranet", "private", "home.arpa", "test", "invalid", "example", "onion"];
const HOST_LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const toBase64Url = (bytes) => Buffer.from(bytes).toString("base64url");
exports.toBase64Url = toBase64Url;
const fromBase64Url = (value) => {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]*$/.test(value))
        throw new FederationError("Not base64url");
    return Buffer.from(value, "base64url");
};
exports.fromBase64Url = fromBase64Url;
const publicKeyFromRaw = (value) => {
    const bytes = (0, exports.fromBase64Url)(value);
    if (bytes.length !== 32)
        throw new FederationError("An Ed25519 public key is 32 bytes");
    return node_crypto_1.default.createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x: (0, exports.toBase64Url)(bytes) }, format: "jwk" });
};
exports.publicKeyFromRaw = publicKeyFromRaw;
const isPublicKey = (value) => {
    try {
        return typeof value === "string" && !!(0, exports.publicKeyFromRaw)(value);
    }
    catch {
        return false;
    }
};
exports.isPublicKey = isPublicKey;
const rawPublicKey = (key) => {
    const { x } = key.export({ format: "jwk" });
    if (!x)
        throw new FederationError("Not an Ed25519 key");
    return x;
};
exports.rawPublicKey = rawPublicKey;
const signEnvelope = (payload, privateKey, keyId) => {
    const bytes = Buffer.from(JSON.stringify(payload), "utf8");
    return { payload: (0, exports.toBase64Url)(bytes), signature: (0, exports.toBase64Url)(node_crypto_1.default.sign(null, bytes, privateKey)), key_id: keyId };
};
exports.signEnvelope = signEnvelope;
const openEnvelope = (envelope, publicKey) => {
    if (!envelope || typeof envelope !== "object")
        throw new FederationError("The envelope is not an object");
    const { payload, signature, key_id } = envelope;
    if (typeof key_id !== "string")
        throw new FederationError("The envelope has no key_id");
    const bytes = (0, exports.fromBase64Url)(payload);
    const signatureBytes = (0, exports.fromBase64Url)(signature);
    if (signatureBytes.length !== 64)
        throw new FederationError("An Ed25519 signature is 64 bytes");
    const key = typeof publicKey === "string" ? (0, exports.publicKeyFromRaw)(publicKey) : publicKey;
    if (!node_crypto_1.default.verify(null, bytes, key, signatureBytes))
        throw new FederationError("The signature does not verify");
    let parsed;
    try {
        parsed = JSON.parse(bytes.toString("utf8"));
    }
    catch {
        throw new FederationError("The payload is not JSON");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        throw new FederationError("The payload is not an object");
    return { key_id, bytes, payload: parsed };
};
exports.openEnvelope = openEnvelope;
const instanceIdFromUrl = (value) => {
    if (!value || !URL.canParse(value))
        return null;
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:")
        return null;
    const host = url.hostname.toLowerCase();
    const port = url.port || (url.protocol === "https:" ? "443" : "80");
    return port === "443" ? host : `${host}:${port}`;
};
exports.instanceIdFromUrl = instanceIdFromUrl;
const splitInstanceId = (id) => {
    const match = /^(\[[0-9a-f:.]+\]|[^:]+)(?::(\d{1,5}))?$/.exec(id);
    if (!match)
        return null;
    return { host: match[1].replace(/^\[|\]$/g, ""), port: match[2] ? Number(match[2]) : 443 };
};
exports.splitInstanceId = splitInstanceId;
const isInstanceId = (value) => {
    if (typeof value !== "string" || value.length > 260 || value !== value.toLowerCase())
        return false;
    const parts = (0, exports.splitInstanceId)(value);
    if (!parts || parts.port < 1 || parts.port > 65535)
        return false;
    if (/:443$/.test(value))
        return false;
    if ((0, node_net_1.isIP)(parts.host))
        return true;
    return parts.host.length <= 253 && parts.host.split(".").every((label) => HOST_LABEL.test(label));
};
exports.isInstanceId = isInstanceId;
const isPrivateInstanceId = (id) => {
    const parts = (0, exports.splitInstanceId)(id);
    if (!parts)
        return true;
    const host = parts.host.replace(/\.$/, "");
    if ((0, node_net_1.isIP)(host) || !host.includes("."))
        return true;
    return PRIVATE_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
};
exports.isPrivateInstanceId = isPrivateInstanceId;
const announceRefusal = (id) => {
    if (!id || !(0, exports.isInstanceId)(id))
        return "This instance has no public address. Set general.serverName or api.endpointPublic to its https URL.";
    if ((0, exports.isPrivateInstanceId)(id))
        return `${id} is localhost, an IP address or a private name, so it can't be announced.`;
    return null;
};
exports.announceRefusal = announceRefusal;
const parseCanonicalId = (value) => {
    if (typeof value !== "string")
        return null;
    const match = /^@(\d{1,20})@(.+)$/.exec(value);
    if (!match || !(0, exports.isInstanceId)(match[2]))
        return null;
    return { id: match[1], instance: match[2] };
};
exports.parseCanonicalId = parseCanonicalId;
const canonicalId = (id, instance) => `@${id}@${instance}`;
exports.canonicalId = canonicalId;
const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
const optionalUrl = (value) => (typeof value === "string" && /^https?:\/\//.test(value) && URL.canParse(value) ? value : null);
const time = (value) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null);
const cleanDiscoveryWelcome = (value) => {
    if (!value || typeof value !== "object")
        return null;
    const raw = value;
    const channels = (Array.isArray(raw.channels) ? raw.channels : [])
        .filter((entry) => !!entry && typeof entry === "object" && typeof entry.name === "string" && !!entry.name.trim())
        .slice(0, exports.MAX_WELCOME_CHANNELS)
        .map((entry) => ({
        name: text(entry.name, 100),
        description: text(entry.description, 100),
        emoji_name: text(entry.emoji_name, 32) || null,
        emoji_url: optionalUrl(entry.emoji_url),
    }));
    const description = text(raw.description, 300);
    return description || channels.length ? { description, channels } : null;
};
exports.cleanDiscoveryWelcome = cleanDiscoveryWelcome;
const cleanDiscoveryRules = (value) => {
    const rules = (Array.isArray(value) ? value : [])
        .filter((entry) => typeof entry === "string" && !!entry.trim())
        .slice(0, exports.MAX_DISCOVERY_RULES)
        .map((entry) => text(entry.trim(), 300));
    return rules.length ? rules : null;
};
exports.cleanDiscoveryRules = cleanDiscoveryRules;
const cleanBlocks = (value, valid) => (Array.isArray(value) ? value : [])
    .filter((entry) => entry && typeof entry === "object" && valid(entry.id))
    .map((entry) => ({ id: entry.id, reason: text(entry.reason, 1000), at: time(entry.at) }));
const cleanInstance = (entry) => {
    if (!(0, exports.isInstanceId)(entry.id))
        return null;
    const url = optionalUrl(entry.url);
    if (!url || (0, exports.instanceIdFromUrl)(url) !== entry.id)
        return null;
    return {
        id: entry.id,
        name: text(entry.name, 100) || entry.id,
        description: text(entry.description, 1000),
        icon_url: optionalUrl(entry.icon_url),
        url,
        source_url: optionalUrl(entry.source_url),
        public_key: (0, exports.isPublicKey)(entry.public_key) ? entry.public_key : null,
        protocol: Number.isSafeInteger(entry.protocol) ? entry.protocol : 0,
        registration: REGISTRATION_STATES.includes(entry.registration) ? entry.registration : "closed",
        state: INSTANCE_STATES.includes(entry.state) ? entry.state : "listed",
        listed_at: time(entry.listed_at),
    };
};
const cleanDiscoveryGuild = (entry, instance) => {
    if (!entry || typeof entry !== "object")
        return null;
    const raw = entry;
    const parsed = (0, exports.parseCanonicalId)(raw.id);
    const owner = instance ?? raw.instance;
    if (!parsed || parsed.instance !== owner)
        return null;
    const invite = optionalUrl(raw.invite_url);
    if (!invite || (0, exports.instanceIdFromUrl)(invite) !== owner)
        return null;
    const members = Number(raw.member_count);
    const memberCount = Number.isSafeInteger(members) && members > 0 ? members : 0;
    const online = Number(raw.presence_count);
    return {
        id: raw.id,
        instance: owner,
        name: text(raw.name, 100) || "Unnamed server",
        description: text(raw.description, 300),
        icon_url: optionalUrl(raw.icon_url),
        member_count: memberCount,
        invite_url: invite,
        ...(raw.verified_at !== undefined && { verified_at: time(raw.verified_at) }),
        ...(Array.isArray(raw.keywords) && { keywords: (0, DiscoverySearch_1.discoveryKeywords)(raw.keywords) }),
        ...(Array.isArray(raw.category_ids) && { category_ids: (0, DiscoverySearch_1.discoveryCategoryIds)(raw.category_ids) }),
        ...(raw.presence_count !== undefined && { presence_count: Number.isSafeInteger(online) && online > 0 ? Math.min(online, memberCount) : 0 }),
        ...(raw.active_at !== undefined && { active_at: time(raw.active_at) }),
        ...(raw.splash_url !== undefined && { splash_url: optionalUrl(raw.splash_url) }),
        ...(raw.welcome !== undefined && { welcome: (0, exports.cleanDiscoveryWelcome)(raw.welcome) }),
        ...(raw.rules !== undefined && { rules: (0, exports.cleanDiscoveryRules)(raw.rules) }),
    };
};
exports.cleanDiscoveryGuild = cleanDiscoveryGuild;
const acceptRegistryDocument = (envelope, options) => {
    const { payload, bytes } = (0, exports.openEnvelope)(envelope, options.publicKey);
    if (payload.version !== 1)
        throw new FederationError(`Unsupported registry document version ${String(payload.version)}`);
    const sequence = payload.sequence;
    if (typeof sequence !== "number" || !Number.isSafeInteger(sequence) || sequence < 0)
        throw new FederationError("The document has no valid sequence");
    if (options.lastSequence != null && sequence < options.lastSequence)
        throw new FederationError(`Refused a rollback: sequence ${sequence} is lower than the accepted ${options.lastSequence}`);
    const expires = time(payload.expires_at);
    const issued = time(payload.issued_at);
    if (!expires || !issued)
        throw new FederationError("The document has no valid issued_at or expires_at");
    if (Date.parse(expires) <= (options.now ?? new Date()).getTime())
        throw new FederationError(`The document expired at ${expires}`);
    const blocked = (payload.blocked && typeof payload.blocked === "object" ? payload.blocked : {});
    const document = {
        version: 1,
        sequence,
        issued_at: issued,
        expires_at: expires,
        min_protocol: Number.isSafeInteger(payload.min_protocol) ? payload.min_protocol : 1,
        instances: (Array.isArray(payload.instances) ? payload.instances : []).flatMap((entry) => (entry && typeof entry === "object" ? (cleanInstance(entry) ?? []) : [])),
        blocked: {
            instances: cleanBlocks(blocked.instances, exports.isInstanceId),
            guilds: cleanBlocks(blocked.guilds, (id) => !!(0, exports.parseCanonicalId)(id)),
            users: cleanBlocks(blocked.users, (id) => !!(0, exports.parseCanonicalId)(id)),
        },
        discovery: (Array.isArray(payload.discovery) ? payload.discovery : []).flatMap((entry) => (0, exports.cleanDiscoveryGuild)(entry) ?? []),
        moves: (0, Moves_1.cleanRegistryMoves)(payload.moves),
    };
    return { document, payload: bytes.toString("utf8") };
};
exports.acceptRegistryDocument = acceptRegistryDocument;
const isDocumentLive = (document, now = new Date()) => !!document && Date.parse(document.expires_at) > now.getTime() && document.min_protocol <= exports.FEDERATION_PROTOCOL;
exports.isDocumentLive = isDocumentLive;
const acceptDiscoveryList = (envelope, instance, publicKey) => {
    const { payload, key_id } = (0, exports.openEnvelope)(envelope, publicKey);
    if (key_id !== instance || payload.instance !== instance)
        throw new FederationError(`The discovery list is not signed as ${instance}`);
    const guilds = Array.isArray(payload.guilds) ? payload.guilds.slice(0, 500) : [];
    return { issued_at: time(payload.issued_at), guilds: guilds.flatMap((entry) => (0, exports.cleanDiscoveryGuild)(entry, instance) ?? []) };
};
exports.acceptDiscoveryList = acceptDiscoveryList;
const parseWellKnown = (value, expectedId) => {
    if (!value || typeof value !== "object")
        throw new FederationError("The well-known document is not an object");
    const raw = value;
    if (raw.id !== expectedId)
        throw new FederationError(`The well-known document names ${String(raw.id)}, not ${expectedId}`);
    if (!(0, exports.isPublicKey)(raw.public_key))
        throw new FederationError("The well-known document has no valid public_key");
    const url = optionalUrl(raw.url);
    if (!url || (0, exports.instanceIdFromUrl)(url) !== expectedId)
        throw new FederationError("The well-known url does not match the instance id");
    const discovery = optionalUrl(raw.discovery_url);
    return {
        id: expectedId,
        name: text(raw.name, 100) || expectedId,
        description: text(raw.description, 1000),
        icon_url: optionalUrl(raw.icon_url),
        url,
        public_key: raw.public_key,
        protocol: Number.isSafeInteger(raw.protocol) ? raw.protocol : 0,
        registration: REGISTRATION_STATES.includes(raw.registration) ? raw.registration : "closed",
        discovery_url: discovery && (0, exports.instanceIdFromUrl)(discovery) === expectedId ? discovery : `${url.replace(/\/+$/, "")}/.well-known/meowcord/discovery`,
        moved_from: (Array.isArray(raw.moved_from) ? raw.moved_from : [])
            .filter(Moves_1.isEnvelope)
            .slice(0, Moves_1.MAX_PREVIOUS_IDS)
            .map((entry) => ({ payload: entry.payload, signature: entry.signature, key_id: entry.key_id })),
    };
};
exports.parseWellKnown = parseWellKnown;
exports.MAX_ANNOUNCE_CONTACTS = 10;
const contactNames = (usernames) => [
    ...new Set(usernames
        .filter((name) => typeof name === "string")
        .map((name) => name.trim().toLowerCase())
        .filter((name) => name.length >= 2 && name.length <= 32 && /^[a-z0-9_.]+$/.test(name) && !name.includes(".."))),
].slice(0, exports.MAX_ANNOUNCE_CONTACTS);
exports.contactNames = contactNames;
const contactHandles = (usernames, id) => (0, exports.contactNames)(usernames).map((name) => `${name}@${id}`);
exports.contactHandles = contactHandles;
exports.MAX_ANNOUNCE_STAT = 1_000_000_000;
const announceStats = (raw) => {
    if (!raw)
        return undefined;
    const clamp = (value) => {
        const number = Number(value);
        return Number.isFinite(number) ? Math.min(exports.MAX_ANNOUNCE_STAT, Math.max(0, Math.floor(number))) : 0;
    };
    return { users: clamp(raw.users), servers: clamp(raw.servers), messages_24h: clamp(raw.messages_24h) };
};
exports.announceStats = announceStats;
const announcePayload = (id, now = new Date(), nonce = node_crypto_1.default.randomBytes(16), contacts, stats) => ({
    type: "announce",
    id,
    sent_at: now.toISOString(),
    nonce: (0, exports.toBase64Url)(nonce),
    ...(contacts ? { contacts: contacts.slice(0, exports.MAX_ANNOUNCE_CONTACTS) } : {}),
    ...(stats ? { stats: (0, exports.announceStats)(stats) } : {}),
});
exports.announcePayload = announcePayload;
const blockSets = (document, local) => {
    const registry = {
        instances: new Set([...(document?.blocked.instances.map((block) => block.id) ?? []), ...(document?.instances.filter((i) => i.state === "blocked").map((i) => i.id) ?? [])]),
        guilds: new Set(document?.blocked.guilds.map((block) => block.id) ?? []),
        users: new Set(document?.blocked.users.map((block) => block.id) ?? []),
    };
    return {
        registry,
        instance: (id) => registry.instances.has(id) || local.instances.includes(id),
        guild: (id) => {
            const parsed = (0, exports.parseCanonicalId)(id);
            return registry.guilds.has(id) || local.guilds.includes(id) || (!!parsed && (registry.instances.has(parsed.instance) || local.instances.includes(parsed.instance)));
        },
        user: (id) => {
            const parsed = (0, exports.parseCanonicalId)(id);
            return registry.users.has(id) || local.users.includes(id) || (!!parsed && (registry.instances.has(parsed.instance) || local.instances.includes(parsed.instance)));
        },
    };
};
exports.blockSets = blockSets;
const effectivePeers = (peers, options) => {
    if (!options.allowUnlistedPeers)
        return [];
    const blocks = (0, exports.blockSets)(options.document, options.local);
    const listed = new Set(options.document?.instances.map((instance) => instance.id) ?? []);
    return [...new Set(peers)].filter((id) => (0, exports.isInstanceId)(id) && id !== options.ownId && !listed.has(id) && !blocks.instance(id));
};
exports.effectivePeers = effectivePeers;
const buildDirectory = (options) => {
    const { document, ownId, local, verification } = options;
    const blocks = (0, exports.blockSets)(document, local);
    const instances = [
        ...document.instances
            .filter((instance) => (instance.state === "active" || instance.state === "listed") && instance.id !== ownId && !blocks.instance(instance.id))
            .map((instance) => ({ ...instance, peer: false })),
        ...(options.peers ?? [])
            .filter((peer) => peer.id !== ownId && !blocks.instance(peer.id) && !document.instances.some((instance) => instance.id === peer.id))
            .map((peer) => ({ ...peer, source_url: null, public_key: null, protocol: exports.FEDERATION_PROTOCOL, state: "peer", listed_at: null, peer: true })),
    ];
    const known = new Set(instances.map((instance) => instance.id));
    const candidates = verification === "registry" ? document.discovery : (options.remoteGuilds ?? []).filter((guild) => options.verifiedIds?.has(guild.id));
    const seen = new Set();
    const guilds = candidates.filter((guild) => {
        if (seen.has(guild.id) || guild.instance === ownId || !known.has(guild.instance) || blocks.guild(guild.id))
            return false;
        if (options.listings?.get(guild.instance)?.has(guild.id) === false)
            return false;
        seen.add(guild.id);
        return true;
    });
    return { instances, guilds };
};
exports.buildDirectory = buildDirectory;
exports.SIGNED_REQUEST_WINDOW = 5 * 60 * 1000;
exports.NONCE_LIFETIME = 10 * 60 * 1000;
exports.FEDERATION_HEADERS = {
    instance: "meowcord-instance",
    timestamp: "meowcord-timestamp",
    nonce: "meowcord-nonce",
    signature: "meowcord-signature",
};
class FederationRequestError extends FederationError {
    code;
    status;
    constructor(code, message, status = 401) {
        super(message);
        this.code = code;
        this.status = status;
    }
}
exports.FederationRequestError = FederationRequestError;
const bodyDigest = (body) => (0, exports.toBase64Url)(node_crypto_1.default
    .createHash("sha256")
    .update(body ?? "")
    .digest());
exports.bodyDigest = bodyDigest;
const signingBase = (parts) => Buffer.from(`${parts.method.toUpperCase()}\n${parts.path}\n${parts.target}\n${parts.timestamp}\n${parts.nonce}\n${(0, exports.bodyDigest)(parts.body)}`, "utf8");
exports.signingBase = signingBase;
const signRequest = (options) => {
    const timestamp = String(options.now ?? Date.now());
    const nonce = options.nonce ?? (0, exports.toBase64Url)(node_crypto_1.default.randomBytes(16));
    const signature = node_crypto_1.default.sign(null, (0, exports.signingBase)({ ...options, timestamp, nonce }), options.privateKey);
    return {
        [exports.FEDERATION_HEADERS.instance]: options.sender,
        [exports.FEDERATION_HEADERS.timestamp]: timestamp,
        [exports.FEDERATION_HEADERS.nonce]: nonce,
        [exports.FEDERATION_HEADERS.signature]: (0, exports.toBase64Url)(signature),
    };
};
exports.signRequest = signRequest;
class NonceCache {
    lifetime;
    capacity;
    #seen = new Map();
    constructor(lifetime = exports.NONCE_LIFETIME, capacity = 200_000) {
        this.lifetime = lifetime;
        this.capacity = capacity;
    }
    claim(key, now = Date.now()) {
        for (const [entry, at] of this.#seen) {
            if (now - at <= this.lifetime && this.#seen.size < this.capacity)
                break;
            this.#seen.delete(entry);
        }
        const at = this.#seen.get(key);
        if (at !== undefined && now - at <= this.lifetime)
            return false;
        this.#seen.delete(key);
        this.#seen.set(key, now);
        return true;
    }
    get size() {
        return this.#seen.size;
    }
}
exports.NonceCache = NonceCache;
const headerValue = (headers, name) => {
    const value = headers[name];
    return Array.isArray(value) ? value[0] : value;
};
const signedRequestSender = (headers) => {
    const sender = headerValue(headers, exports.FEDERATION_HEADERS.instance);
    if (!(0, exports.isInstanceId)(sender))
        throw new FederationRequestError("bad_signature", "Meowcord-Instance is missing or not an instance id");
    return sender;
};
exports.signedRequestSender = signedRequestSender;
const verifyRequest = (options) => {
    const sender = (0, exports.signedRequestSender)(options.headers);
    const timestamp = headerValue(options.headers, exports.FEDERATION_HEADERS.timestamp) ?? "";
    const nonce = headerValue(options.headers, exports.FEDERATION_HEADERS.nonce) ?? "";
    const signature = headerValue(options.headers, exports.FEDERATION_HEADERS.signature) ?? "";
    const now = options.now ?? Date.now();
    if (!/^\d{1,16}$/.test(timestamp) || Math.abs(now - Number(timestamp)) > exports.SIGNED_REQUEST_WINDOW)
        throw new FederationRequestError("bad_timestamp", "Meowcord-Timestamp is missing or more than 5 minutes off");
    let nonceBytes;
    let signatureBytes;
    try {
        nonceBytes = (0, exports.fromBase64Url)(nonce);
        signatureBytes = (0, exports.fromBase64Url)(signature);
    }
    catch {
        throw new FederationRequestError("bad_signature", "Meowcord-Nonce or Meowcord-Signature is not base64url");
    }
    if (nonceBytes.length !== 16)
        throw new FederationRequestError("bad_signature", "Meowcord-Nonce is not 16 bytes");
    if (signatureBytes.length !== 64)
        throw new FederationRequestError("bad_signature", "Meowcord-Signature is not 64 bytes");
    const key = typeof options.publicKey === "string" ? (0, exports.publicKeyFromRaw)(options.publicKey) : options.publicKey;
    const base = (0, exports.signingBase)({ method: options.method, path: options.path, target: options.target, timestamp, nonce, body: options.body });
    if (!node_crypto_1.default.verify(null, base, key, signatureBytes))
        throw new FederationRequestError("bad_signature", "The signature does not verify");
    if (!options.nonces.claim(`${sender}:${nonce}`, now))
        throw new FederationRequestError("replayed", "This nonce was used in the last 10 minutes", 409);
    return { sender, timestamp: Number(timestamp), nonce };
};
exports.verifyRequest = verifyRequest;
const federationTrustDecision = (options) => {
    const { id, ownId } = options;
    const self = ownId ?? "this instance";
    const refuse = (reason, detail) => ({ trust: null, reason, detail });
    if (!options.enabled)
        return refuse("disabled", `Federation is turned off on ${self}.`);
    if (!options.document)
        return refuse("no_registry", `${self} has no current copy of the registry list.`);
    if (!(0, exports.isInstanceId)(id))
        return refuse("invalid", `${id} isn't a valid instance id.`);
    if (id === ownId)
        return refuse("own", `${id} is this instance.`);
    if ((0, exports.blockSets)(options.document, options.local).instance(id))
        return refuse("blocked", `${id} is blocked on ${self}.`);
    if (options.movedTo && options.movedTo !== id)
        return refuse("moved", `${id} moved to ${options.movedTo}, and requests now go to and come from ${options.movedTo}.`);
    const minimum = Math.max(2, options.document.min_protocol);
    const listed = options.document.instances.find((instance) => instance.id === id);
    if (!listed && options.bridge) {
        const source = options.document.instances.find((instance) => instance.id === options.bridge?.from);
        if (source?.state === "active" &&
            source.public_key === options.bridge.public_key &&
            source.protocol >= minimum &&
            !(0, exports.blockSets)(options.document, options.local).instance(source.id))
            return { trust: { source: "registry", public_key: source.public_key }, reason: null, detail: null };
    }
    if (listed) {
        if (listed.state !== "active")
            return refuse("inactive", `The registry lists ${id} as ${listed.state}, and only active instances federate.`);
        if (!listed.public_key)
            return refuse("no_key", `The registry has no federation key for ${id}.`);
        if (!(listed.protocol >= minimum))
            return refuse("old_protocol", `${id} runs federation protocol ${listed.protocol ?? "unknown"}, and ${minimum} or newer is needed.`);
        return { trust: { source: "registry", public_key: listed.public_key }, reason: null, detail: null };
    }
    if (!options.allowUnlistedPeers || !options.peers.includes(id))
        return refuse("unlisted", `${id} isn't in ${self}'s copy of the registry list. Instances fetch the list every 5 minutes, so a newly approved instance can take that long to show up.`);
    if (options.peerProtocol == null)
        return refuse("peer_unreadable", `${self} couldn't read the well-known document of ${id}.`);
    if (options.peerProtocol < minimum)
        return refuse("old_protocol", `${id} runs federation protocol ${options.peerProtocol}, and ${minimum} or newer is needed.`);
    return { trust: { source: "peer", public_key: null }, reason: null, detail: null };
};
exports.federationTrustDecision = federationTrustDecision;
const federationTrust = (options) => (0, exports.federationTrustDecision)(options).trust;
exports.federationTrust = federationTrust;
const instancesJsonEntry = (wellKnown, sourceUrl) => ({
    id: wellKnown.id,
    name: wellKnown.name,
    description: wellKnown.description,
    url: wellKnown.url,
    icon_url: wellKnown.icon_url,
    source_url: sourceUrl,
    registration: wellKnown.registration,
});
exports.instancesJsonEntry = instancesJsonEntry;
//# sourceMappingURL=Protocol.js.map