"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readAvatarCornerRadius = exports.isAvatarCornerRadius = exports.AVATAR_CORNER_RADIUS_MAX = exports.AVATAR_CORNER_RADIUS_FIELD = void 0;
exports.withAvatarCornerRadius = withAvatarCornerRadius;
exports.AVATAR_CORNER_RADIUS_FIELD = "avatar_corner_radius";
exports.AVATAR_CORNER_RADIUS_MAX = 50;
const isAvatarCornerRadius = (value) => Number.isInteger(value) && value >= 0 && value <= exports.AVATAR_CORNER_RADIUS_MAX;
exports.isAvatarCornerRadius = isAvatarCornerRadius;
const readAvatarCornerRadius = (value) => ((0, exports.isAvatarCornerRadius)(value) ? value : null);
exports.readAvatarCornerRadius = readAvatarCornerRadius;
function withAvatarCornerRadius(user, radius, keepNull = false) {
    const value = (0, exports.readAvatarCornerRadius)(radius);
    if (value !== null || keepNull)
        Object.assign(user, { [exports.AVATAR_CORNER_RADIUS_FIELD]: value });
    else
        delete user[exports.AVATAR_CORNER_RADIUS_FIELD];
    return user;
}
//# sourceMappingURL=AvatarCornerRadius.js.map