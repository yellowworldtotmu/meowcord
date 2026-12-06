"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL" }), async (req, res) => {
    const message = await database_1.Message.findOne({
        where: { id: req.params.message_id, channel_id: req.params.channel_id },
    });
    if (!message?.interaction)
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    const { id, type, name, command_id, options } = message.interaction;
    const command = command_id ? await database_1.ApplicationCommand.findOne({ where: { id: command_id } }) : null;
    res.json({
        id,
        type,
        name,
        application_command: command
            ? (0, ApplicationCommands_1.serializeCommand)(command)
            : {
                id: command_id,
                application_id: message.application_id,
                name: name.split(" ")[0],
                type: 1,
                version: "0",
            },
        options: options ?? [],
    });
});
exports.default = router;
//# sourceMappingURL=interaction-data.js.map