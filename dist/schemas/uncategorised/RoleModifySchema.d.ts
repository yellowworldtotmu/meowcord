export interface RoleModifySchema {
    /**
     * @maxLength 100
     */
    name?: string;
    /**
     * @maxLength 32
     */
    permissions?: string;
    color?: number;
    hoist?: boolean;
    mentionable?: boolean;
    position?: number;
    icon?: string | null;
    /**
     * @maxLength 32
     */
    unicode_emoji?: string | null;
    colors?: {
        primary_color: number;
        secondary_color?: number | null | undefined;
        tertiary_color?: number | null | undefined;
    } | undefined;
}
//# sourceMappingURL=RoleModifySchema.d.ts.map