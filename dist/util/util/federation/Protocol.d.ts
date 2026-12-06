import { KeyObject } from "node:crypto";
import { RegistryMove } from "./Moves";
export declare const FEDERATION_PROTOCOL = 2;
export declare const REGISTRY_KEY_ID = "registry-1";
export declare const DEFAULT_REGISTRY_URL = "https://meowcord-registry.tiag.workers.dev";
export declare const DEFAULT_REGISTRY_PUBLIC_KEY = "f0jm9Szfa52pkT0nWkeZK4D1wa3NUZ9hceWaFQLZYrk";
export type InstanceState = "active" | "listed" | "suspended" | "blocked";
export type RegistrationState = "open" | "invite" | "approval" | "closed";
export type DiscoveryVerification = "registry" | "instance";
export interface SignedEnvelope {
    payload: string;
    signature: string;
    key_id: string;
}
export interface RegistryInstance {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    url: string;
    source_url: string | null;
    public_key: string | null;
    protocol: number;
    registration: RegistrationState;
    state: InstanceState;
    listed_at: string | null;
}
export interface RegistryBlock {
    id: string;
    reason: string;
    at: string | null;
}
export interface DiscoveryGuild {
    id: string;
    instance: string;
    name: string;
    description: string;
    icon_url: string | null;
    member_count: number;
    invite_url: string;
    verified_at?: string | null;
    keywords?: string[];
    category_ids?: number[];
    presence_count?: number;
    active_at?: string | null;
    splash_url?: string | null;
    welcome?: DiscoveryWelcome | null;
    rules?: string[] | null;
}
export interface DiscoveryWelcomeChannel {
    name: string;
    description: string;
    emoji_name: string | null;
    emoji_url: string | null;
}
export interface DiscoveryWelcome {
    description: string;
    channels: DiscoveryWelcomeChannel[];
}
export declare const MAX_WELCOME_CHANNELS = 5;
export declare const MAX_DISCOVERY_RULES = 16;
export interface RegistryDocument {
    version: number;
    sequence: number;
    issued_at: string;
    expires_at: string;
    min_protocol: number;
    instances: RegistryInstance[];
    blocked: {
        instances: RegistryBlock[];
        guilds: RegistryBlock[];
        users: RegistryBlock[];
    };
    discovery: DiscoveryGuild[];
    moves: RegistryMove[];
}
export interface WellKnownDocument {
    protocol: number;
    software: string;
    version: string;
    id: string;
    url: string;
    name: string;
    description: string;
    icon_url: string | null;
    public_key: string;
    registration: RegistrationState;
    federation: {
        enabled: boolean;
        accepts_unlisted: boolean;
    };
    discovery_url: string;
    moved_from?: SignedEnvelope[];
}
export interface LocalBlockLists {
    instances: string[];
    guilds: string[];
    users: string[];
}
export declare class FederationError extends Error {
}
export declare const toBase64Url: (bytes: Uint8Array) => string;
export declare const fromBase64Url: (value: unknown) => Buffer<ArrayBuffer>;
export declare const publicKeyFromRaw: (value: string) => KeyObject;
export declare const isPublicKey: (value: unknown) => value is string;
export declare const rawPublicKey: (key: KeyObject) => string;
export declare const signEnvelope: (payload: unknown, privateKey: KeyObject, keyId: string) => SignedEnvelope;
export declare const openEnvelope: (envelope: unknown, publicKey: string | KeyObject) => {
    key_id: string;
    bytes: Buffer<ArrayBuffer>;
    payload: Record<string, unknown>;
};
export declare const instanceIdFromUrl: (value: string | null | undefined) => string | null;
export declare const splitInstanceId: (id: string) => {
    host: string;
    port: number;
} | null;
export declare const isInstanceId: (value: unknown) => value is string;
export declare const isPrivateInstanceId: (id: string) => boolean;
export declare const announceRefusal: (id: string | null) => string | null;
export declare const parseCanonicalId: (value: unknown) => {
    id: string;
    instance: string;
} | null;
export declare const canonicalId: (id: string, instance: string) => string;
export declare const cleanDiscoveryWelcome: (value: unknown) => DiscoveryWelcome | null;
export declare const cleanDiscoveryRules: (value: unknown) => string[] | null;
export declare const cleanDiscoveryGuild: (entry: unknown, instance?: string) => DiscoveryGuild | null;
export declare const acceptRegistryDocument: (envelope: unknown, options: {
    publicKey: string;
    lastSequence?: number | null;
    now?: Date;
}) => {
    document: RegistryDocument;
    payload: string;
};
export declare const isDocumentLive: (document: Pick<RegistryDocument, "expires_at" | "min_protocol"> | null | undefined, now?: Date) => boolean;
export declare const acceptDiscoveryList: (envelope: unknown, instance: string, publicKey: string) => {
    issued_at: string | null;
    guilds: DiscoveryGuild[];
};
export declare const parseWellKnown: (value: unknown, expectedId: string) => {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    url: string;
    public_key: string;
    protocol: number;
    registration: RegistrationState;
    discovery_url: string;
    moved_from: {
        payload: string;
        signature: string;
        key_id: string;
    }[];
};
export declare const MAX_ANNOUNCE_CONTACTS = 10;
export declare const contactNames: (usernames: unknown[]) => string[];
export declare const contactHandles: (usernames: unknown[], id: string) => string[];
export declare const MAX_ANNOUNCE_STAT = 1000000000;
export interface AnnounceStats {
    users: number;
    servers: number;
    messages_24h: number;
}
export declare const announceStats: (raw: Partial<Record<keyof AnnounceStats, unknown>> | null | undefined) => AnnounceStats | undefined;
export declare const announcePayload: (id: string, now?: Date, nonce?: Uint8Array, contacts?: string[], stats?: AnnounceStats) => {
    type: "announce";
    id: string;
    sent_at: string;
    nonce: string;
    contacts?: string[] | undefined;
    stats?: AnnounceStats | undefined;
};
export declare const blockSets: (document: Pick<RegistryDocument, "blocked" | "instances"> | null | undefined, local: LocalBlockLists) => {
    registry: {
        instances: Set<string>;
        guilds: Set<string>;
        users: Set<string>;
    };
    instance: (id: string) => boolean;
    guild: (id: string) => boolean;
    user: (id: string) => boolean;
};
export declare const effectivePeers: (peers: string[], options: {
    allowUnlistedPeers: boolean;
    ownId: string | null;
    document: Pick<RegistryDocument, "blocked" | "instances"> | null;
    local: LocalBlockLists;
}) => string[];
export interface DirectoryPeer {
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    url: string;
    registration: RegistrationState;
}
export declare const buildDirectory: (options: {
    document: RegistryDocument;
    ownId: string | null;
    local: LocalBlockLists;
    verification: DiscoveryVerification;
    peers?: DirectoryPeer[];
    remoteGuilds?: DiscoveryGuild[];
    verifiedIds?: Set<string>;
    listings?: Map<string, Set<string>>;
}) => {
    instances: ({
        id: string;
        name: string;
        description: string;
        icon_url: string | null;
        url: string;
        source_url: string | null;
        public_key: string | null;
        protocol: number;
        registration: RegistrationState;
        state: InstanceState;
        listed_at: string | null;
        peer: boolean;
    } | {
        id: string;
        name: string;
        description: string;
        icon_url: string | null;
        url: string;
        registration: RegistrationState;
        source_url: null;
        public_key: null;
        protocol: number;
        state: "peer";
        listed_at: null;
        peer: boolean;
    })[];
    guilds: DiscoveryGuild[];
};
export declare const SIGNED_REQUEST_WINDOW: number;
export declare const NONCE_LIFETIME: number;
export declare const FEDERATION_HEADERS: {
    readonly instance: "meowcord-instance";
    readonly timestamp: "meowcord-timestamp";
    readonly nonce: "meowcord-nonce";
    readonly signature: "meowcord-signature";
};
export declare class FederationRequestError extends FederationError {
    code: string;
    status: number;
    constructor(code: string, message: string, status?: number);
}
export declare const bodyDigest: (body: Uint8Array | string | null | undefined) => string;
export declare const signingBase: (parts: {
    method: string;
    path: string;
    target: string;
    timestamp: string;
    nonce: string;
    body?: Uint8Array | string | null;
}) => Buffer<ArrayBuffer>;
export declare const signRequest: (options: {
    method: string;
    path: string;
    target: string;
    sender: string;
    body?: Uint8Array | string | null;
    privateKey: KeyObject;
    now?: number;
    nonce?: string;
}) => {
    "meowcord-instance": string;
    "meowcord-timestamp": string;
    "meowcord-nonce": string;
    "meowcord-signature": string;
};
export declare class NonceCache {
    #private;
    private lifetime;
    private capacity;
    constructor(lifetime?: number, capacity?: number);
    claim(key: string, now?: number): boolean;
    get size(): number;
}
export declare const signedRequestSender: (headers: Record<string, string | string[] | undefined>) => string;
export declare const verifyRequest: (options: {
    method: string;
    path: string;
    target: string;
    headers: Record<string, string | string[] | undefined>;
    body?: Uint8Array | string | null;
    publicKey: string | KeyObject;
    nonces: NonceCache;
    now?: number;
}) => {
    sender: string;
    timestamp: number;
    nonce: string;
};
type TrustOptions = {
    id: string;
    ownId: string | null;
    enabled: boolean;
    document: Pick<RegistryDocument, "blocked" | "instances" | "min_protocol"> | null;
    local: LocalBlockLists;
    allowUnlistedPeers: boolean;
    peers: string[];
    peerProtocol?: number | null;
    movedTo?: string | null;
    bridge?: {
        from: string;
        public_key: string;
    } | null;
};
export type DistrustReason = "disabled" | "no_registry" | "invalid" | "own" | "blocked" | "inactive" | "no_key" | "old_protocol" | "unlisted" | "peer_unreadable" | "moved";
export type TrustDecision = {
    trust: {
        source: "registry";
        public_key: string;
    } | {
        source: "peer";
        public_key: null;
    };
    reason: null;
    detail: null;
} | {
    trust: null;
    reason: DistrustReason;
    detail: string;
};
export declare const federationTrustDecision: (options: TrustOptions) => TrustDecision;
export declare const federationTrust: (options: TrustOptions) => {
    source: "registry";
    public_key: string;
} | {
    source: "peer";
    public_key: null;
} | null;
export declare const instancesJsonEntry: (wellKnown: Pick<WellKnownDocument, "id" | "name" | "description" | "url" | "icon_url" | "registration">, sourceUrl: string | null) => {
    id: string;
    name: string;
    description: string;
    url: string;
    icon_url: string | null;
    source_url: string | null;
    registration: RegistrationState;
};
export {};
//# sourceMappingURL=Protocol.d.ts.map