import { FederationState, Guild } from "@spacebar/database";
import { DiscoverySort, DiscoveryWelcome, LocalBlockLists, RegistrationState, RegistryDocument, RemoteDiscoveryIndex, WellKnownDocument } from "@spacebar/util";
export declare const instanceUrl: () => string | null;
export declare const instanceId: () => string | null;
export declare const registrationState: () => RegistrationState;
export declare const wellKnownDocument: () => WellKnownDocument | null;
export declare const loadState: () => Promise<FederationState>;
export declare const resetRegistryState: () => Promise<void>;
export declare const currentDocument: (state?: FederationState) => Promise<RegistryDocument | null>;
export declare const liveDocument: () => Promise<RegistryDocument | null>;
export declare const localBlocks: () => Promise<LocalBlockLists>;
export declare const refreshRegistry: () => Promise<FederationState>;
export declare const refreshPeers: () => Promise<void>;
export declare const announceContacts: (id: string) => Promise<string[]>;
export declare const announceStatsFor: () => Promise<import("@spacebar/util").AnnounceStats | undefined>;
export declare const announce: (manual?: boolean) => Promise<FederationState>;
export declare const announceSoon: (delayMs?: number) => void;
export declare const proxiedImage: (value: string | null | undefined) => string | null;
export declare const directory: () => Promise<{
    available: false;
    reason: string;
    verification?: undefined;
    instances?: undefined;
    guilds?: undefined;
    index?: undefined;
} | {
    reason?: undefined;
    available: true;
    verification: "instance" | "registry";
    instances: {
        id: string;
        name: string;
        description: string;
        icon_url: string | null;
        url: string;
        registration: RegistrationState;
        state: "peer" | import("@spacebar/util").InstanceState;
        guild_count: number;
    }[];
    guilds: {
        id: string;
        instance: string;
        instance_name: string;
        instance_icon_url: string | null;
        name: string;
        description: string;
        icon_url: string | null;
        splash_url: string | null;
        member_count: number;
        presence_count: number | null;
        keywords: string[];
        category_ids: number[];
        active_at: string | null;
        created_at: string | null;
        verified: boolean;
        invite_url: string;
        welcome: {
            description: string;
            channels: {
                name: string;
                description: string;
                emoji_name: string | null;
                emoji_url: string | null;
            }[];
        } | null;
        rules: string[] | null;
    }[];
    index: RemoteDiscoveryIndex<{
        id: string;
        instance: string;
        instance_name: string;
        instance_icon_url: string | null;
        name: string;
        description: string;
        icon_url: string | null;
        splash_url: string | null;
        member_count: number;
        presence_count: number | null;
        keywords: string[];
        category_ids: number[];
        active_at: string | null;
        created_at: string | null;
        verified: boolean;
        invite_url: string;
        welcome: {
            description: string;
            channels: {
                name: string;
                description: string;
                emoji_name: string | null;
                emoji_url: string | null;
            }[];
        } | null;
        rules: string[] | null;
    }>;
}>;
export declare const invalidateDirectory: () => void;
export declare const cachedDirectory: () => Promise<{
    available: false;
    reason: string;
    verification?: undefined;
    instances?: undefined;
    guilds?: undefined;
    index?: undefined;
} | {
    reason?: undefined;
    available: true;
    verification: "instance" | "registry";
    instances: {
        id: string;
        name: string;
        description: string;
        icon_url: string | null;
        url: string;
        registration: RegistrationState;
        state: "peer" | import("@spacebar/util").InstanceState;
        guild_count: number;
    }[];
    guilds: {
        id: string;
        instance: string;
        instance_name: string;
        instance_icon_url: string | null;
        name: string;
        description: string;
        icon_url: string | null;
        splash_url: string | null;
        member_count: number;
        presence_count: number | null;
        keywords: string[];
        category_ids: number[];
        active_at: string | null;
        created_at: string | null;
        verified: boolean;
        invite_url: string;
        welcome: {
            description: string;
            channels: {
                name: string;
                description: string;
                emoji_name: string | null;
                emoji_url: string | null;
            }[];
        } | null;
        rules: string[] | null;
    }[];
    index: RemoteDiscoveryIndex<{
        id: string;
        instance: string;
        instance_name: string;
        instance_icon_url: string | null;
        name: string;
        description: string;
        icon_url: string | null;
        splash_url: string | null;
        member_count: number;
        presence_count: number | null;
        keywords: string[];
        category_ids: number[];
        active_at: string | null;
        created_at: string | null;
        verified: boolean;
        invite_url: string;
        welcome: {
            description: string;
            channels: {
                name: string;
                description: string;
                emoji_name: string | null;
                emoji_url: string | null;
            }[];
        } | null;
        rules: string[] | null;
    }>;
}>;
export declare const searchDirectory: (options: {
    query?: unknown;
    categoryIds?: number[];
    instance?: string | null;
    sort?: DiscoverySort;
    offset: number;
    limit: number;
}) => Promise<{
    available: false;
    reason: string;
    verification?: undefined;
    instances?: undefined;
    guilds?: undefined;
    index?: undefined;
} | {
    available: true;
    verification: "instance" | "registry";
    instances: {
        id: string;
        name: string;
        description: string;
        icon_url: string | null;
        url: string;
        registration: RegistrationState;
        state: "peer" | import("@spacebar/util").InstanceState;
        guild_count: number;
    }[];
    match_counts: Record<string, number> | null;
    guilds: {
        id: string;
        instance: string;
        instance_name: string;
        instance_icon_url: string | null;
        name: string;
        description: string;
        icon_url: string | null;
        splash_url: string | null;
        member_count: number;
        presence_count: number | null;
        keywords: string[];
        category_ids: number[];
        active_at: string | null;
        created_at: string | null;
        verified: boolean;
        invite_url: string;
        has_welcome: boolean;
        rule_count: number;
    }[];
    total: number;
    offset: number;
    limit: number;
    sort: "active" | "members" | "newest" | "relevance";
    instance: string | null;
}>;
export declare const directoryGuild: (id: string) => Promise<{
    id: string;
    instance: string;
    instance_name: string;
    instance_icon_url: string | null;
    name: string;
    description: string;
    icon_url: string | null;
    splash_url: string | null;
    member_count: number;
    presence_count: number | null;
    keywords: string[];
    category_ids: number[];
    active_at: string | null;
    created_at: string | null;
    verified: boolean;
    invite_url: string;
    welcome: {
        description: string;
        channels: {
            name: string;
            description: string;
            emoji_name: string | null;
            emoji_url: string | null;
        }[];
    } | null;
    rules: string[] | null;
    instance_description: string;
    instance_url: string | null;
    instance_registration: RegistrationState | null;
} | null>;
export declare const remoteDiscoveryCandidates: () => Promise<{
    id: string;
    instance: string;
    name: string;
    description: string;
    icon_url: string | null;
    member_count: number;
    invite_url: string;
    keywords?: string[];
    category_ids?: number[];
    presence_count?: number;
    active_at?: string | null;
    splash_url?: string | null;
    welcome?: DiscoveryWelcome | null;
    rules?: string[] | null;
    blocked: boolean;
    verified_at: Date | null;
}[]>;
export declare const permanentInvite: (guildId: string) => Promise<string | null>;
export declare const guildIconUrl: (guild: Pick<Guild, "id" | "icon">) => string | null;
export declare const ownDiscoveryGuilds: () => Promise<{
    id: string;
    name: string;
    description: string;
    icon_url: string | null;
    member_count: number;
    presence_count: number;
    keywords: string[];
    category_ids: number[];
    active_at: string | null;
    splash_url: string | null;
    welcome: DiscoveryWelcome | null;
    rules: string[] | null;
    invite_url: string;
}[]>;
export declare const guildSplashUrl: (guild: Pick<Guild, "id" | "splash" | "discovery_splash" | "banner">) => string | null;
export declare const signedDiscoveryList: () => Promise<import("@spacebar/util").SignedEnvelope | null>;
export declare const invalidateSignedDiscoveryList: () => void;
export declare const ensurePermanentInvite: (guild: Pick<Guild, "id" | "owner_id" | "system_channel_id">) => Promise<string | null>;
export declare const guildRegistryStatus: (document: RegistryDocument | null, canonical: string, local: LocalBlockLists) => "blocked" | "pending" | "unknown" | "verified";
export declare const federationStatus: () => Promise<{
    sequence: number | null;
    issued_at: Date | null;
    expires_at: Date | null;
    accepted_at: Date | null;
    last_fetch_at: Date | null;
    last_error: string | null;
    live: boolean;
    min_protocol: number | null;
    announce: {
        at: Date | null;
        status: string | null;
        error: string | null;
    };
}>;
export declare function runFederationCycle(): Promise<void>;
export declare function startFederation(): void;
//# sourceMappingURL=federation.d.ts.map