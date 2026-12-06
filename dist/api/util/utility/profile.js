"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveProfileCollectibles = exports.profileMetadata = exports.isSubscriptionBadge = void 0;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const SUBSCRIPTION_BADGE = /^(?:premium(?:_|$)|nitro(?:_|$)|subscriber(?:_|$)|guild_booster(?:_|$))/;
const isSubscriptionBadge = (badge) => SUBSCRIPTION_BADGE.test(badge.id) || SUBSCRIPTION_BADGE.test(badge.icon) || badge.icon === "2ba85e8026a8614b640c2837bcdfe21b";
exports.isSubscriptionBadge = isSubscriptionBadge;
const profileMetadata = (source) => {
    const collectibles = source.profile_collectibles ?? [];
    const effect = collectibles.find((x) => x.type === util_1.CollectibleItemType.PROFILE_EFFECT);
    return {
        ...(source instanceof database_1.Member ? { guild_id: source.guild_id } : {}),
        bio: source.bio ?? "",
        accent_color: source instanceof database_1.User ? (source.accent_color ?? null) : null,
        banner: source.banner ?? null,
        pronouns: source.pronouns ?? "",
        theme_colors: source.theme_colors?.length ? source.theme_colors.map(Number) : null,
        popout_animation_particle_type: null,
        emoji: null,
        profile_effect: effect ? { id: effect.sku_id, expires_at: null } : null,
        collectibles,
    };
};
exports.profileMetadata = profileMetadata;
const resolveProfileCollectibles = async (current, sku_ids, profile_effect_id) => {
    let next = sku_ids === undefined ? [...(current ?? [])] : [];
    for (const sku_id of sku_ids ?? []) {
        const item = (await util_1.Collectibles.item(sku_id, util_1.CollectibleItemType.PROFILE_EFFECT)) ?? (await util_1.Collectibles.item(sku_id, util_1.CollectibleItemType.PROFILE_FRAME));
        if (!item)
            throw (0, util_1.FieldErrors)({ collectibles_sku_ids: { code: "50057", message: "Invalid SKU" } });
        next = next.filter((x) => x.type !== item.type);
        next.push({ sku_id: item.sku_id, type: item.type, expires_at: null });
    }
    if (profile_effect_id !== undefined) {
        next = next.filter((x) => x.type !== util_1.CollectibleItemType.PROFILE_EFFECT);
        if (profile_effect_id) {
            const effect = await util_1.Collectibles.item(profile_effect_id, util_1.CollectibleItemType.PROFILE_EFFECT);
            if (!effect)
                throw (0, util_1.FieldErrors)({ profile_effect_id: { code: "50057", message: "Invalid SKU" } });
            next.push({ sku_id: effect.sku_id, type: effect.type, expires_at: null });
        }
    }
    return next;
};
exports.resolveProfileCollectibles = resolveProfileCollectibles;
//# sourceMappingURL=profile.js.map