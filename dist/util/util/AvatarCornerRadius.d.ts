export declare const AVATAR_CORNER_RADIUS_FIELD = "avatar_corner_radius";
export declare const AVATAR_CORNER_RADIUS_MAX = 50;
export declare const isAvatarCornerRadius: (value: unknown) => value is number;
export declare const readAvatarCornerRadius: (value: unknown) => number | null;
export declare function withAvatarCornerRadius<T extends object>(user: T, radius: number | null | undefined, keepNull?: boolean): T & {
    avatar_corner_radius?: number | null;
};
//# sourceMappingURL=AvatarCornerRadius.d.ts.map