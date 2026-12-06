"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleTags = exports.RoleColors = void 0;
class RoleColors {
    primary_color;
    secondary_color; // only used for "holographic" and "gradient" styles
    tertiary_color; // only used for "holographic" style
    toJSON() {
        return {
            ...this,
            secondary_color: this.secondary_color ?? undefined,
            tertiary_color: this.tertiary_color ?? undefined,
        };
    }
}
exports.RoleColors = RoleColors;
class RoleTags {
    bot_id;
    integration_id;
    subscription_listing_id;
    // ??? https://github.com/discord-userdoccers/discord-userdoccers/issues/576 - in other words, types are currently unknown
    premium_subscriber;
    available_for_purchase;
    guild_connections;
    toJSON() {
        return {
            ...this,
            // "forward compatibility"
            premium_subscriber: this.premium_subscriber ? null : undefined,
            available_for_purchase: this.available_for_purchase ? null : undefined,
            guild_connections: this.subscription_listing_id ? null : undefined,
        };
    }
}
exports.RoleTags = RoleTags;
//# sourceMappingURL=Role.js.map