export declare function listClanBadges(): {
    id: number;
    name: string;
    pack: string;
    staff_only: boolean;
}[];
/**
 * Draws a server tag badge as standalone SVG, or returns null when the templates aren't there (the client
 * cache hasn't been generated) or the badge type is unknown.
 */
export declare function renderClanBadge(badge: number | string | null | undefined, primary: string | null | undefined, secondary: string | null | undefined, size?: number): string | null;
//# sourceMappingURL=clanBadges.d.ts.map