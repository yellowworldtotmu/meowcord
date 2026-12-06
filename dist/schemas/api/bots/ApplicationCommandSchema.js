"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationIntegrationType = exports.InteractionContextType = exports.ApplicationCommandHandlerType = exports.ApplicationCommandType = void 0;
var ApplicationCommandType;
(function (ApplicationCommandType) {
    ApplicationCommandType[ApplicationCommandType["CHAT_INPUT"] = 1] = "CHAT_INPUT";
    ApplicationCommandType[ApplicationCommandType["USER"] = 2] = "USER";
    ApplicationCommandType[ApplicationCommandType["MESSAGE"] = 3] = "MESSAGE";
    ApplicationCommandType[ApplicationCommandType["PRIMARY_ENTRY_POINT"] = 4] = "PRIMARY_ENTRY_POINT";
})(ApplicationCommandType || (exports.ApplicationCommandType = ApplicationCommandType = {}));
var ApplicationCommandHandlerType;
(function (ApplicationCommandHandlerType) {
    ApplicationCommandHandlerType[ApplicationCommandHandlerType["APP_HANDLER"] = 1] = "APP_HANDLER";
    ApplicationCommandHandlerType[ApplicationCommandHandlerType["DISCORD_LAUNCH_ACTIVITY"] = 2] = "DISCORD_LAUNCH_ACTIVITY";
    ApplicationCommandHandlerType[ApplicationCommandHandlerType["APP_HANDLER_LAUNCH_ACTIVITY"] = 3] = "APP_HANDLER_LAUNCH_ACTIVITY";
})(ApplicationCommandHandlerType || (exports.ApplicationCommandHandlerType = ApplicationCommandHandlerType = {}));
var InteractionContextType;
(function (InteractionContextType) {
    InteractionContextType[InteractionContextType["GUILD"] = 0] = "GUILD";
    InteractionContextType[InteractionContextType["BOT_DM"] = 1] = "BOT_DM";
    InteractionContextType[InteractionContextType["PRIVATE_CHANNEL"] = 2] = "PRIVATE_CHANNEL";
})(InteractionContextType || (exports.InteractionContextType = InteractionContextType = {}));
var ApplicationIntegrationType;
(function (ApplicationIntegrationType) {
    ApplicationIntegrationType[ApplicationIntegrationType["GUILD_INSTALL"] = 0] = "GUILD_INSTALL";
    ApplicationIntegrationType[ApplicationIntegrationType["USER_INSTALL"] = 1] = "USER_INSTALL";
})(ApplicationIntegrationType || (exports.ApplicationIntegrationType = ApplicationIntegrationType = {}));
//# sourceMappingURL=ApplicationCommandSchema.js.map