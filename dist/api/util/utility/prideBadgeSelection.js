"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicPrideBadges = exports.isPrideBadgeSelection = void 0;
const prideBadges_1 = require("@spacebar/api/util/utility/prideBadges");
const util_1 = require("@spacebar/util");
const isPrideBadgeSelection = (flags) => Array.isArray(flags) && flags.length <= prideBadges_1.PRIDE_BADGES.length && flags.every((slug) => typeof slug === "string" && prideBadges_1.PRIDE_BADGES.some((badge) => badge.slug === slug));
exports.isPrideBadgeSelection = isPrideBadgeSelection;
const publicPrideBadges = () => {
    const cdn = (util_1.Config.get().cdn.endpointPublic || "").replace(/\/+$/, "");
    return {
        max_selections: prideBadges_1.PRIDE_BADGES.length,
        badges: prideBadges_1.PRIDE_BADGE_CATALOG.map(({ slug, id, description, icon, source, aliases }) => ({
            slug,
            id,
            description,
            aliases,
            icon_url: `${cdn}/badge-icons/${icon}.png`,
            source,
        })),
    };
};
exports.publicPrideBadges = publicPrideBadges;
//# sourceMappingURL=prideBadgeSelection.js.map