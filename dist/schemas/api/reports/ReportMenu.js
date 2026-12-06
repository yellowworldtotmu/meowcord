"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportButtonType = exports.ReportMenuTypeNames = exports.ReportMenuType = void 0;
var ReportMenuType;
(function (ReportMenuType) {
    ReportMenuType["GUILD"] = "guild";
    ReportMenuType["GUILD_DISCOVERY"] = "guild_discovery";
    ReportMenuType["GUILD_DIRECTORY_ENTRY"] = "guild_directory_entry";
    ReportMenuType["GUILD_SCHEDULED_EVENT"] = "guild_scheduled_event";
    ReportMenuType["MESSAGE"] = "message";
    ReportMenuType["STAGE_CHANNEL"] = "stage_channel";
    ReportMenuType["FIRST_DM"] = "first_dm";
    ReportMenuType["USER"] = "user";
    ReportMenuType["APPLICATION"] = "application";
    ReportMenuType["WIDGET"] = "widget";
})(ReportMenuType || (exports.ReportMenuType = ReportMenuType = {}));
exports.ReportMenuTypeNames = {
    [ReportMenuType.GUILD]: "guild",
    [ReportMenuType.GUILD_DISCOVERY]: "guild_discovery",
    [ReportMenuType.GUILD_DIRECTORY_ENTRY]: "guild_directory_entry",
    [ReportMenuType.GUILD_SCHEDULED_EVENT]: "guild_scheduled_event",
    [ReportMenuType.MESSAGE]: "message",
    [ReportMenuType.STAGE_CHANNEL]: "stage_channel",
    [ReportMenuType.FIRST_DM]: "first_dm",
    [ReportMenuType.USER]: "user",
    [ReportMenuType.APPLICATION]: "application",
    [ReportMenuType.WIDGET]: "widget",
};
var ReportButtonType;
(function (ReportButtonType) {
    ReportButtonType["SUBMIT"] = "submit";
    ReportButtonType["DONE"] = "done";
    ReportButtonType["CANCEL"] = "cancel";
    ReportButtonType["NEXT"] = "next";
})(ReportButtonType || (exports.ReportButtonType = ReportButtonType = {}));
//# sourceMappingURL=ReportMenu.js.map