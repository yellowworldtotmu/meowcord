"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_GUILD_TAG = void 0;
exports.dropGuildTags = dropGuildTags;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Presence_1 = require("./Presence");
exports.NO_GUILD_TAG = { identity_guild_id: null, identity_enabled: false, tag: null, badge: null };
async function dropGuildTags(guild_id, user_ids) {
    if (user_ids && !user_ids.length)
        return 0;
    const wearers = await database_1.User.find({
        where: {
            primary_guild: (0, typeorm_1.Raw)((alias) => `${alias} ->> 'identity_guild_id' = :guild_id`, { guild_id }),
            ...(user_ids ? { id: (0, typeorm_1.In)(user_ids) } : {}),
        },
    });
    for (const user of wearers) {
        user.primary_guild = { ...exports.NO_GUILD_TAG };
        await user.save();
        await (0, util_1.emitEvent)({ event: "USER_UPDATE", user_id: user.id, data: user.toPrivateUser() });
        (0, util_1.trackBackground)((0, Presence_1.broadcastUserUpdate)(user.id).catch(() => undefined));
    }
    return wearers.length;
}
//# sourceMappingURL=GuildTags.js.map