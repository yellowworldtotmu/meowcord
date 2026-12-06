"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const discord_protos_1 = require("discord-protos");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
const parseSettings = (parse) => {
    let settings;
    try {
        settings = parse();
    }
    catch {
        throw (0, util_1.FieldErrors)({
            settings: { code: "BASE_TYPE_INVALID", message: "Invalid settings payload." },
        });
    }
    const customStatus = settings.status?.customStatus;
    (0, UserFieldCaps_1.assertMaxLength)("status.custom_status.text", customStatus?.text, UserFieldCaps_1.UserFieldCaps.customStatusText);
    (0, UserFieldCaps_1.assertMaxLength)("status.custom_status.emoji_name", customStatus?.emojiName, UserFieldCaps_1.UserFieldCaps.customStatusEmojiName);
    return settings;
};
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
    spacebarOnly: false, // maps to /users/@me/settings-proto/1
}), async (req, res) => {
    const userSettings = await database_1.UserSettingsProtos.getOrDefault(req.user_id);
    res.json({
        settings: discord_protos_1.PreloadedUserSettings.toBase64(userSettings.userSettings),
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "SettingsProtoUpdateSchema",
    responses: {
        200: {
            body: "SettingsProtoUpdateResponse",
        },
    },
    spacebarOnly: false, // maps to /users/@me/settings-proto/1
}), async (req, res) => {
    const { settings, required_data_version } = req.body;
    const { atomic } = req.query;
    const updatedSettings = parseSettings(() => discord_protos_1.PreloadedUserSettings.fromBase64(settings));
    const resultObj = await database_1.UserSettingsProtos.withLock(req.user_id, () => patchUserSettings(req.user_id, updatedSettings, required_data_version, atomic == "true"));
    res.json({
        settings: discord_protos_1.PreloadedUserSettings.toBase64(resultObj.settings),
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
        settings: discord_protos_1.PreloadedUserSettings.toJson(userSettings.userSettings),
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
    const updatedSettings = parseSettings(() => discord_protos_1.PreloadedUserSettings.fromJson(settings));
    const resultObj = await database_1.UserSettingsProtos.withLock(req.user_id, () => patchUserSettings(req.user_id, updatedSettings, required_data_version, atomic == "true"));
    res.json({
        settings: discord_protos_1.PreloadedUserSettings.toJson(resultObj.settings),
        out_of_date: resultObj.out_of_date,
    });
});
//#endregion
async function patchUserSettings(userId, updatedSettings, required_data_version, atomic = false) {
    const userSettings = await database_1.UserSettingsProtos.getOrDefault(userId);
    let settings = userSettings.userSettings;
    if (required_data_version && settings.versions && settings.versions.dataVersion > required_data_version) {
        return {
            settings: settings,
            out_of_date: true,
        };
    }
    if ((process.env.LOG_PROTO_UPDATES || process.env.LOG_PROTO_SETTINGS_UPDATES) && process.env.LOG_PROTO_SETTINGS_UPDATES !== "false")
        console.log(`Updating user settings for user ${userId} with atomic=${atomic}:`, updatedSettings);
    if (!atomic) {
        settings = discord_protos_1.PreloadedUserSettings.fromJson(Object.assign(discord_protos_1.PreloadedUserSettings.toJson(settings), discord_protos_1.PreloadedUserSettings.toJson(updatedSettings)));
    }
    else {
        settings = discord_protos_1.PreloadedUserSettings.fromJson(util_1.OrmUtils.mergeDeep(discord_protos_1.PreloadedUserSettings.toJson(settings), discord_protos_1.PreloadedUserSettings.toJson(updatedSettings)));
    }
    settings = await userSettings.commitUserSettings(settings, updatedSettings.versions?.clientVersion);
    return {
        settings: settings,
        out_of_date: false,
    };
}
exports.default = router;
//# sourceMappingURL=1.js.map