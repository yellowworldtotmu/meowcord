export type ClanBadgeShade = {
    ch: "P" | "S";
    c0: number;
    c1: number;
    def: string;
};
export interface CustomClanBadge {
    id: number;
    name: string;
    staff_only: boolean;
    pack?: string;
    grid: string[];
    palette: Record<string, string | ClanBadgeShade>;
}
export declare const CUSTOM_CLAN_BADGE_PACK = "Custom Icon Pack";
export declare const discordClanBadgePack: (id: number) => string;
export declare const CUSTOM_CLAN_BADGES: CustomClanBadge[];
export declare const clanBadgeColorCount: (badge: CustomClanBadge) => 1 | 2;
export declare const customClanBadge: (id: number | string | null | undefined) => CustomClanBadge | undefined;
export declare const clanBadgePack: (badge: CustomClanBadge) => string;
export declare const isStaffOnlyClanBadge: (id: number | string | null | undefined) => boolean;
//# sourceMappingURL=ClanBadges.d.ts.map