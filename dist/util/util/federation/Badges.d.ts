export declare const MAX_REMOTE_BADGES = 12;
export declare const MAX_REMOTE_BADGE_DESCRIPTION = 100;
export type RemoteBadgeKind = "pride" | "staff" | "badge";
export interface RemoteBadge {
    id: string;
    kind: RemoteBadgeKind;
    description: string;
    pride_flag?: string;
    icon?: string;
}
export interface WireBadge {
    id: string;
    description: string;
    icon: string;
    pride_flag?: string;
    staff?: boolean;
}
export declare const isReservedBadgeId: (id: string) => boolean;
export declare const cleanBadgeText: (value: unknown, max?: number) => string;
export declare const looksLikeStaffBadge: (id: string, description: string) => boolean;
export declare const badgeIconOrigin: (origin: string) => string | null;
export declare const remoteBadgeIcon: (value: unknown, origin: string) => string | null;
export declare function sanitizeRemoteBadges(raw: unknown, options: {
    origin: string;
    prideFlags: ReadonlySet<string>;
    reserved?: (id: string) => boolean;
    reservedIcon?: (icon: string) => boolean;
}): RemoteBadge[];
export declare const readStoredBadges: (value: unknown, prideFlags: ReadonlySet<string>) => RemoteBadge[];
export declare const remoteBadgeTooltip: (badge: Pick<RemoteBadge, "kind" | "description">, instance: string) => string;
//# sourceMappingURL=Badges.d.ts.map