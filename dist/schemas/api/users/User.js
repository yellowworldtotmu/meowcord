"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserProfileModifySchema = exports.UserAccountModifySchema = exports.UserFlags = exports.PrivateUserProjection = exports.PublicUserProjection = exports.PrivateUserEnum = exports.PublicUserEnum = void 0;
// TODO: maybe move the one thing this depends on to
const util_1 = require("@spacebar/util/util");
var PublicUserEnum;
(function (PublicUserEnum) {
    PublicUserEnum[PublicUserEnum["username"] = 0] = "username";
    PublicUserEnum[PublicUserEnum["discriminator"] = 1] = "discriminator";
    PublicUserEnum[PublicUserEnum["global_name"] = 2] = "global_name";
    PublicUserEnum[PublicUserEnum["id"] = 3] = "id";
    PublicUserEnum[PublicUserEnum["public_flags"] = 4] = "public_flags";
    PublicUserEnum[PublicUserEnum["avatar"] = 5] = "avatar";
    PublicUserEnum[PublicUserEnum["accent_color"] = 6] = "accent_color";
    PublicUserEnum[PublicUserEnum["banner"] = 7] = "banner";
    PublicUserEnum[PublicUserEnum["bio"] = 8] = "bio";
    PublicUserEnum[PublicUserEnum["bot"] = 9] = "bot";
    PublicUserEnum[PublicUserEnum["system"] = 10] = "system";
    PublicUserEnum[PublicUserEnum["premium_since"] = 11] = "premium_since";
    PublicUserEnum[PublicUserEnum["premium_type"] = 12] = "premium_type";
    PublicUserEnum[PublicUserEnum["theme_colors"] = 13] = "theme_colors";
    PublicUserEnum[PublicUserEnum["pronouns"] = 14] = "pronouns";
    PublicUserEnum[PublicUserEnum["badge_ids"] = 15] = "badge_ids";
    PublicUserEnum[PublicUserEnum["avatar_decoration_data"] = 16] = "avatar_decoration_data";
    PublicUserEnum[PublicUserEnum["display_name_styles"] = 17] = "display_name_styles";
    PublicUserEnum[PublicUserEnum["collectibles"] = 18] = "collectibles";
    PublicUserEnum[PublicUserEnum["primary_guild"] = 19] = "primary_guild";
    PublicUserEnum[PublicUserEnum["avatar_corner_radius"] = 20] = "avatar_corner_radius";
})(PublicUserEnum || (exports.PublicUserEnum = PublicUserEnum = {}));
var PrivateUserEnum;
(function (PrivateUserEnum) {
    PrivateUserEnum[PrivateUserEnum["flags"] = 0] = "flags";
    PrivateUserEnum[PrivateUserEnum["mfa_enabled"] = 1] = "mfa_enabled";
    PrivateUserEnum[PrivateUserEnum["email"] = 2] = "email";
    PrivateUserEnum[PrivateUserEnum["phone"] = 3] = "phone";
    PrivateUserEnum[PrivateUserEnum["verified"] = 4] = "verified";
    PrivateUserEnum[PrivateUserEnum["nsfw_allowed"] = 5] = "nsfw_allowed";
    PrivateUserEnum[PrivateUserEnum["premium"] = 6] = "premium";
    PrivateUserEnum[PrivateUserEnum["premium_type"] = 7] = "premium_type";
    PrivateUserEnum[PrivateUserEnum["purchased_flags"] = 8] = "purchased_flags";
    PrivateUserEnum[PrivateUserEnum["premium_usage_flags"] = 9] = "premium_usage_flags";
    PrivateUserEnum[PrivateUserEnum["disabled"] = 10] = "disabled";
    PrivateUserEnum[PrivateUserEnum["settings"] = 11] = "settings";
    // locale
})(PrivateUserEnum || (exports.PrivateUserEnum = PrivateUserEnum = {}));
exports.PublicUserProjection = Object.values(PublicUserEnum).filter((x) => typeof x === "string");
exports.PrivateUserProjection = [...exports.PublicUserProjection, ...Object.values(PrivateUserEnum).filter((x) => typeof x === "string")];
// This causes a failure in openapi.js...?
class UserFlags extends util_1.BitField {
    static FLAGS = {
        DISCORD_EMPLOYEE: 1n << 0n,
        PARTNERED_SERVER_OWNER: 1n << 1n,
        HYPESQUAD_EVENTS: 1n << 2n,
        BUGHUNTER_LEVEL_1: 1n << 3n,
        MFA_SMS: 1n << 4n,
        PREMIUM_PROMO_DISMISSED: 1n << 5n,
        HOUSE_BRAVERY: 1n << 6n,
        HOUSE_BRILLIANCE: 1n << 7n,
        HOUSE_BALANCE: 1n << 8n,
        EARLY_SUPPORTER: 1n << 9n,
        TEAM_USER: 1n << 10n,
        TRUST_AND_SAFETY: 1n << 11n,
        SYSTEM: 1n << 12n,
        HAS_UNREAD_URGENT_MESSAGES: 1n << 13n,
        BUGHUNTER_LEVEL_2: 1n << 14n,
        UNDERAGE_DELETED: 1n << 15n,
        VERIFIED_BOT: 1n << 16n,
        EARLY_VERIFIED_BOT_DEVELOPER: 1n << 17n,
        CERTIFIED_MODERATOR: 1n << 18n,
        BOT_HTTP_INTERACTIONS: 1n << 19n,
        SPAMMER: 1n << 20n,
        // @deprecated
        DISABLE_PREMIUM: 1n << 21n,
        ACTIVE_DEVELOPER: 1n << 22n,
        PROVISIONAL_ACCOUNT: 1n << 23n,
        // Where did 24-32 go???
        // spacebar-only: name tags drawn by the patched client, kept under bit 31 so 32-bit flag checks in clients still see them.
        // OFFICIAL_TAG and SYSTEM_TAG show the ✓ OFFICIAL and ✓ SYSTEM tags, AI_ACCOUNT the green AI tag instead of BOT
        OFFICIAL_TAG: 1n << 28n,
        SYSTEM_TAG: 1n << 29n,
        AI_ACCOUNT: 1n << 30n,
        HIGH_GLOBAL_RATE_LIMIT: 1n << 33n,
        DELETED: 1n << 34n,
        DISABLED_SUSPICIOUS_ACCOUNT: 1n << 35n,
        SELF_DELETED: 1n << 36n,
        PREMIUM_DISCIRMINATOR: 1n << 37n,
        USED_DESKTOP_CLIENT: 1n << 38n,
        USED_WEB_CLIENT: 1n << 39n,
        USED_MOBILE_CLIENT: 1n << 40n,
        DISABLED: 1n << 41n,
        // 42 is unknown...
        HAS_SESSION_STARTED: 1n << 43n,
        QUARANTINED: 1n << 44n,
        // 45 and 46 are unknown...
        PREMIUM_ELEGIBLE_FOR_UNIQUE_USERNAME: 1n << 47n,
        // 48 and 49 are unknown...
        COLLABORATOR: 1n << 50n,
        RESTRICTED_COLLABORATOR: 1n << 51n,
    };
}
exports.UserFlags = UserFlags;
// OAuth2 only (account.global_name.update) - why can this be null?
class UserAccountModifySchema {
    /**
     * @maxLength 32
     */
    global_name;
}
exports.UserAccountModifySchema = UserAccountModifySchema;
class UserProfileModifySchema {
    /**
     * @maxLength 40
     */
    pronouns;
    /**
     * @maxLength 190
     */
    bio;
    banner;
    accent_color;
    theme_colors;
    //@deprecated - what even was this
    /**
     * @maxLength 64
     */
    popout_animation_particle_type;
    //@deprecated - what even was this
    /**
     * @maxLength 64
     */
    emoji_id;
    /**
     * @maxLength 64
     */
    profile_effect_id;
    collectibles_sku_ids;
}
exports.UserProfileModifySchema = UserProfileModifySchema;
//# sourceMappingURL=User.js.map