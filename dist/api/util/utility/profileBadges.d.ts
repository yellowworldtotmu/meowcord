import { User } from "@spacebar/database";
import { localProfileBadges } from "./remoteBadges";
export declare const DIRECTORY_STAFF_BADGE_ID = 22;
type ProfileBadge = Awaited<ReturnType<typeof localProfileBadges>>[number];
type BadgeOwner = Pick<User, "id" | "badge_ids" | "federated_instance" | "pride_badges" | "account_preferences">;
export declare const directoryBadge: (badge: ProfileBadge, hidden: boolean) => {
    badge_id: string | number;
    name: string;
    description: string;
    owned: boolean;
    hidden: boolean;
    is_earnable: boolean;
    simple_icon_url: string;
    simple_icon_raster_url: string;
    link: string | null;
    tiers: never[];
    current_tier: null;
    next_tier: null;
    requirements: never[];
    progress: never[];
    obtained_at: null;
    tier_obtained_at: null;
};
export declare function badgeDirectory(user: BadgeOwner, includeHidden: boolean): Promise<{
    badge_id: string | number;
    name: string;
    description: string;
    owned: boolean;
    hidden: boolean;
    is_earnable: boolean;
    simple_icon_url: string;
    simple_icon_raster_url: string;
    link: string | null;
    tiers: never[];
    current_tier: null;
    next_tier: null;
    requirements: never[];
    progress: never[];
    obtained_at: null;
    tier_obtained_at: null;
}[]>;
export declare function loadBadgeOwner(userId: string, viewerId: string): Promise<{
    user: User;
    self: boolean;
}>;
export {};
//# sourceMappingURL=profileBadges.d.ts.map