import type { User } from "@spacebar/database";
export declare const MAX_BADGE_SETTING_IDS = 256;
export interface BadgeSettings {
    display_order: string[];
    hidden_badges: string[];
}
export declare const isStaffBadge: (badge: {
    id: string;
}) => boolean;
export declare const badgeSettings: (user: Pick<User, "account_preferences">) => BadgeSettings;
export declare function arrangeBadges<T extends {
    id: string;
}>(badges: T[], settings: BadgeSettings): {
    visible: T[];
    hidden: T[];
};
export declare function mergeBadgeSettings(current: BadgeSettings, owned: {
    id: string;
}[], body: {
    display_order?: unknown;
    hidden_badges?: unknown;
}): BadgeSettings;
//# sourceMappingURL=badgeSettings.d.ts.map