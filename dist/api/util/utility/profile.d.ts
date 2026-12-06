import { Member, User } from "@spacebar/database";
import { ProfileCollectible } from "@spacebar/schemas";
export declare const isSubscriptionBadge: (badge: {
    id: string;
    icon: string;
}) => boolean;
export declare const profileMetadata: (source: User | Member) => {
    guild_id?: string | undefined;
    bio: string;
    accent_color: number | null;
    banner: string | null;
    pronouns: string;
    theme_colors: number[] | null;
    popout_animation_particle_type: null;
    emoji: null;
    profile_effect: {
        id: string;
        expires_at: null;
    } | null;
    collectibles: ProfileCollectible[];
};
export declare const resolveProfileCollectibles: (current: ProfileCollectible[] | null | undefined, sku_ids?: string[] | null, profile_effect_id?: string | null) => Promise<ProfileCollectible[]>;
//# sourceMappingURL=profile.d.ts.map