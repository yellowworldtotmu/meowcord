"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const discord_protos_1 = require("discord-protos");
const middlewares_1 = require("@spacebar/api/middlewares");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const parseSettings = (parse) => {
    try {
        return parse();
    }
    catch {
        throw (0, util_1.FieldErrors)({
            settings: { code: "BASE_TYPE_INVALID", message: "Invalid settings payload." },
        });
    }
};
const SEED_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
async function withSeededFrecency(userId, settings) {
    const stored = settings.guildAndChannelFrecency?.guildAndChannels ?? {};
    const since = (BigInt(Date.now() - SEED_WINDOW_MS - util_1.Snowflake.EPOCH) << 22n).toString();
    const [messages, recipients] = await Promise.all([
        database_1.Message.find({
            where: { author_id: userId, id: (0, typeorm_1.MoreThan)(since) },
            select: { id: true, channel_id: true, guild_id: true },
            order: { id: "DESC" },
            take: 500,
        }),
        database_1.Recipient.find({
            where: { user_id: userId, closed: false },
            relations: { channel: true },
            select: { id: true, channel: { id: true, last_message_id: true } },
        }),
    ]);
    const uses = new Map();
    const track = (key, at) => {
        if (!key)
            return;
        const list = uses.get(key) ?? [];
        list.push(at);
        uses.set(key, list);
    };
    for (const message of messages) {
        const at = BigInt(util_1.Snowflake.deconstruct(message.id).timestamp);
        track(message.channel_id, at);
        track(message.guild_id, at);
    }
    for (const { channel } of recipients)
        if (channel?.last_message_id && !uses.has(channel.id))
            track(channel.id, BigInt(util_1.Snowflake.deconstruct(channel.last_message_id).timestamp));
    const missing = [...uses].filter(([key]) => !stored[key]);
    if (!missing.length)
        return settings;
    const seeded = missing
        .sort(([, a], [, b]) => b.length - a.length)
        .slice(0, Math.max(0, 100 - Object.keys(stored).length))
        .map(([key, list]) => [
        key,
        {
            totalUses: list.length,
            recentUses: list.slice(0, 10).sort((a, b) => (a < b ? -1 : 1)),
            frecency: -1,
            score: 0,
        },
    ]);
    return {
        ...settings,
        guildAndChannelFrecency: { guildAndChannels: { ...stored, ...Object.fromEntries(seeded) } },
    };
}
//#region Protobuf
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "SettingsProtoResponse",
        },
    },
    query: {
        atomic: {
            type: "boolean",
            description: "Whether to try to apply the settings update atomically (default false)",
        },
    },
    spacebarOnly: false, // maps to /users/@me/settings-proto/2
}), async (req, res) => {
    const userSettings = await database_1.UserSettingsProtos.getOrDefault(req.user_id);
    res.json({
        settings: discord_protos_1.FrecencyUserSettings.toBase64(await withSeededFrecency(req.user_id, userSettings.frecencySettings)),
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "SettingsProtoUpdateSchema",
    responses: {
        200: {
            body: "SettingsProtoUpdateResponse",
        },
    },
    spacebarOnly: false, // maps to /users/@me/settings-proto/2
}), async (req, res) => {
    const { settings, required_data_version } = req.body;
    const { atomic } = req.query;
    const updatedSettings = parseSettings(() => discord_protos_1.FrecencyUserSettings.fromBase64(settings));
    const resultObj = await database_1.UserSettingsProtos.withLock(req.user_id, () => patchUserSettings(req.user_id, updatedSettings, required_data_version, atomic == "true"));
    res.json({
        settings: discord_protos_1.FrecencyUserSettings.toBase64(resultObj.settings),
        out_of_date: resultObj.out_of_date,
    });
});
//#endregion
//#region JSON
router.get("/json", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "SettingsProtoJsonResponse",
        },
    },
    spacebarOnly: true,
}), async (req, res) => {
    const userSettings = await database_1.UserSettingsProtos.getOrDefault(req.user_id);
    res.json({
        settings: discord_protos_1.FrecencyUserSettings.toJson(await withSeededFrecency(req.user_id, userSettings.frecencySettings)),
    });
});
router.patch("/json", (0, middlewares_1.route)({
    requestBody: "SettingsProtoUpdateJsonSchema",
    responses: {
        200: {
            body: "SettingsProtoUpdateJsonResponse",
        },
    },
    query: {
        atomic: {
            type: "boolean",
            description: "Whether to try to apply the settings update atomically (default false)",
        },
    },
    spacebarOnly: true,
}), async (req, res) => {
    const { settings, required_data_version } = req.body;
    const { atomic } = req.query;
    const updatedSettings = parseSettings(() => discord_protos_1.FrecencyUserSettings.fromJson(settings));
    const resultObj = await database_1.UserSettingsProtos.withLock(req.user_id, () => patchUserSettings(req.user_id, updatedSettings, required_data_version, atomic == "true"));
    res.json({
        settings: discord_protos_1.FrecencyUserSettings.toJson(resultObj.settings),
        out_of_date: resultObj.out_of_date,
    });
});
//#endregion
async function patchUserSettings(userId, updatedSettings, required_data_version, atomic = false) {
    const userSettings = await database_1.UserSettingsProtos.getOrDefault(userId);
    let settings = userSettings.frecencySettings;
    if (required_data_version && settings.versions && settings.versions.dataVersion > required_data_version) {
        return {
            settings: settings,
            out_of_date: true,
        };
    }
    if ((process.env.LOG_PROTO_UPDATES || process.env.LOG_PROTO_FRECENCY_UPDATES) && process.env.LOG_PROTO_FRECENCY_UPDATES !== "false")
        console.log(`Updating frecency settings for user ${userId} with atomic=${atomic}:`, updatedSettings);
    if (!atomic) {
        settings = discord_protos_1.FrecencyUserSettings.fromJson(Object.assign(discord_protos_1.FrecencyUserSettings.toJson(settings), discord_protos_1.FrecencyUserSettings.toJson(updatedSettings)));
    }
    else {
        settings = discord_protos_1.FrecencyUserSettings.fromJson(util_1.OrmUtils.mergeDeep(discord_protos_1.FrecencyUserSettings.toJson(settings), discord_protos_1.FrecencyUserSettings.toJson(updatedSettings)));
    }
    settings.versions = {
        clientVersion: updatedSettings.versions?.clientVersion ?? settings.versions?.clientVersion ?? 0,
        serverVersion: settings.versions?.serverVersion ?? 0,
        dataVersion: (settings.versions?.dataVersion ?? 0) + 1,
    };
    userSettings.frecencySettings = settings;
    await userSettings.save();
    await (0, util_1.emitEvent)({
        user_id: userId,
        event: "USER_SETTINGS_PROTO_UPDATE",
        data: {
            settings: {
                proto: discord_protos_1.FrecencyUserSettings.toBase64(settings),
                type: 2,
            },
            json_settings: {
                proto: discord_protos_1.FrecencyUserSettings.toJson(settings),
                type: "frecency_settings",
            },
            partial: false, // Unsure how this should behave
        },
    });
    // This should also send a USER_SETTINGS_UPDATE event, but that isn't sent
    // when using the USER_SETTINGS_PROTOS capability, so we ignore it for now.
    return {
        settings: settings,
        out_of_date: false,
    };
}
exports.default = router;
//# sourceMappingURL=2.js.map