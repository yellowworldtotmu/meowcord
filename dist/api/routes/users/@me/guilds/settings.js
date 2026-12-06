"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guilds } = req.body;
    const requested = Object.entries(guilds ?? {});
    if (requested.length > UserFieldCaps_1.UserFieldCaps.guildSettingsBulk)
        throw (0, util_1.FieldErrors)({ guilds: { code: "BASE_TYPE_MAX_LENGTH", message: `Must be ${UserFieldCaps_1.UserFieldCaps.guildSettingsBulk} or fewer in length.` } });
    const validate = (0, schemas_1.getAjv)().getSchema("UserGuildSettingsSchema");
    for (const [guild_id, settings] of requested)
        if (guild_id.length > 64 || (validate && !validate(settings)))
            throw (0, util_1.FieldErrors)({ [`guilds.${guild_id.slice(0, 64)}`]: { code: "BASE_TYPE_INVALID", message: "Invalid guild settings." } });
    const entries = await Promise.all(requested.map(([guild_id, settings]) => database_1.Member.updateGuildSettings(req.user_id, guild_id === "null" || guild_id === "@me" ? null : guild_id, settings)));
    res.json(entries);
});
exports.default = router;
//# sourceMappingURL=settings.js.map