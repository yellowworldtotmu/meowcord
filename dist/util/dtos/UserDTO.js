"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MinimalPublicUserDTO = void 0;
class MinimalPublicUserDTO {
    avatar;
    discriminator;
    id;
    public_flags;
    username;
    badge_ids;
    constructor(user) {
        this.avatar = user.avatar;
        this.discriminator = user.discriminator;
        this.id = user.id;
        this.public_flags = user.public_flags;
        this.username = user.username;
        this.badge_ids = user.badge_ids;
    }
}
exports.MinimalPublicUserDTO = MinimalPublicUserDTO;
//# sourceMappingURL=UserDTO.js.map