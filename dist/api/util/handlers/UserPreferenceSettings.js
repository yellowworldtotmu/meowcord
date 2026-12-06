"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserPreferenceSettings = updateUserPreferenceSettings;
const database_1 = require("@spacebar/database");
const discord_protos_1 = require("discord-protos");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
async function updateUserPreferenceSettings(user_id, body, alsoInTransaction) {
    if (body.locale === "en")
        body.locale = "en-US";
    const categories = Object.entries(database_1.UserSettings.toProtoCategories(body));
    const presence = body.status && ["online", "idle", "dnd", "invisible"].includes(body.status) ? body.status : null;
    const { user, settings, protos } = await database_1.UserSettingsProtos.withLock(user_id, () => database_1.User.getRepository().manager.transaction(async (manager) => {
        const user = await manager.findOneOrFail(database_1.User, {
            where: { id: user_id, bot: false },
            relations: { settings: true },
        });
        const needsSettingsLink = !user.settings;
        if (!user.settings)
            user.settings = database_1.UserSettings.create({
                ...body,
                friend_source_flags: body.friend_source_flags ?? { all: true },
            });
        else
            user.settings.assign(body);
        if (body.guild_folders)
            user.settings.guild_folders = body.guild_folders;
        await manager.save(user.settings);
        if (needsSettingsLink)
            await manager.createQueryBuilder().relation(database_1.User, "settings").of(user_id).set(user.settings.index);
        const protos = await database_1.UserSettingsProtos.getOrDefault(user_id, false, manager);
        if (categories.length) {
            const current = discord_protos_1.PreloadedUserSettings.toJson(protos.userSettings);
            for (const [category, values] of categories)
                current[category] = { ...current[category], ...values };
            protos.stageUserSettings(discord_protos_1.PreloadedUserSettings.fromJson(current));
            await manager.save(protos);
        }
        if (presence)
            await manager.update(database_1.Session, { user_id, status: (0, typeorm_1.Not)("offline") }, { status: presence });
        await alsoInTransaction?.(manager);
        return { user, settings: user.settings, protos };
    }));
    if (categories.length)
        await protos.announceUserSettings();
    if (presence)
        await (0, util_1.broadcastPresence)(user.id, user.toPublicUser());
    return settings.toLegacy(protos.userSettings);
}
//# sourceMappingURL=UserPreferenceSettings.js.map