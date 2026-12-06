import { User } from "@spacebar/database";
import { WireUser } from "./federationIds";
export interface RemoteProfile {
    username: string;
    global_name: string | null;
    avatar: string | null;
    avatar_decoration_data: unknown;
    collectibles: unknown;
    banner: string | null;
    accent_color: number | null;
    pronouns: string | null;
    bio: string;
    public_flags: number;
    avatar_corner_radius: number | null;
}
declare const PROFILE_KEYS: readonly ["global_name", "avatar", "avatar_decoration_data", "collectibles", "banner", "accent_color", "pronouns", "bio", "public_flags", "avatar_corner_radius"];
export declare const profileOf: (user: Pick<User, "username" | (typeof PROFILE_KEYS)[number]>) => RemoteProfile;
export declare const isShadow: (user: Pick<User, "federated_instance"> | null | undefined) => boolean;
export declare function upsertShadows(users: WireUser[]): Promise<void>;
export declare function applyProfile(local_id: string, canonical: string, raw: unknown): Promise<void>;
export declare function refreshRemoteProfile(local_id: string, canonical: string): Promise<boolean>;
export declare function fetchRemoteProfile(canonical: string): Promise<Record<string, unknown> | null>;
export declare function ensureShadow(canonical: string, profile?: unknown): Promise<string>;
export declare function lookupRemoteHandle(handle: string): Promise<string | null>;
export declare function actorBlocked(canonical: string): Promise<boolean>;
export declare function publicProfile(user: User): Promise<{
    username: string;
    global_name: string | null;
    avatar: string | null;
    avatar_decoration_data: unknown;
    collectibles: unknown;
    banner: string | null;
    accent_color: number | null;
    pronouns: string | null;
    bio: string;
    public_flags: number;
    avatar_corner_radius: number | null;
    id: string;
    bot: boolean;
    discriminator: string;
    badges: import("@spacebar/util").WireBadge[];
}>;
export {};
//# sourceMappingURL=federationShadows.d.ts.map