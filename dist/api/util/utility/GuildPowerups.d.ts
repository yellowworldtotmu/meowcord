export declare const GUILD_POWERUPS_APPLICATION_ID = "1340102344645283891";
export declare function guildPowerupListings(): {
    id: string;
    summary: string;
    description: string;
    published: boolean;
    benefits: never[];
    powerup_metadata: {
        category_type: "level" | "perk";
        animated_image_url: string | null;
        static_image_url: string | null;
        store_removal_date: null;
        deactivation_cooldown_period_days: number;
    };
    sku: {
        id: string;
        type: number;
        application_id: string;
        product_line: number;
        name: string;
        slug: string;
        flags: number;
        access_type: number;
        features: never[];
        show_age_gate: boolean;
        premium: boolean;
        dependent_sku_id: string | null;
        manifest_labels: null;
        release_date: null;
        powerup_metadata: {
            boost_price: number;
            guild_features: {
                features: string[];
                additional_emoji_slots: number;
                additional_sticker_slots: number;
                additional_sound_slots: number;
            };
            animated_image_url: string | null;
            static_image_url: string | null;
        };
    };
}[];
export declare function guildPowerupEntitlements(guild_id: string, user_id: string): {
    id: string;
    sku_id: string;
    application_id: string;
    user_id: string;
    guild_id: string;
    type: number;
    deleted: boolean;
    consumed: boolean;
    starts_at: null;
    ends_at: null;
    gift_code_flags: number;
    sku: {
        id: string;
        type: number;
        application_id: string;
        product_line: number;
        name: string;
        slug: string;
        flags: number;
        access_type: number;
        features: never[];
        show_age_gate: boolean;
        premium: boolean;
        dependent_sku_id: string | null;
        manifest_labels: null;
        release_date: null;
        powerup_metadata: {
            boost_price: number;
            guild_features: {
                features: string[];
                additional_emoji_slots: number;
                additional_sticker_slots: number;
                additional_sound_slots: number;
            };
            animated_image_url: string | null;
            static_image_url: string | null;
        };
    };
}[];
//# sourceMappingURL=GuildPowerups.d.ts.map