"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReadStateFlags = exports.ReadStateType = void 0;
var ReadStateType;
(function (ReadStateType) {
    ReadStateType[ReadStateType["CHANNEL"] = 0] = "CHANNEL";
    ReadStateType[ReadStateType["GUILD_EVENT"] = 1] = "GUILD_EVENT";
    ReadStateType[ReadStateType["NOTIFICATION_CENTER"] = 2] = "NOTIFICATION_CENTER";
    ReadStateType[ReadStateType["GUILD_HOME"] = 3] = "GUILD_HOME";
    ReadStateType[ReadStateType["GUILD_ONBOARDING_QUESTION"] = 4] = "GUILD_ONBOARDING_QUESTION";
    ReadStateType[ReadStateType["MESSAGE_REQUESTS"] = 5] = "MESSAGE_REQUESTS";
})(ReadStateType || (exports.ReadStateType = ReadStateType = {}));
var ReadStateFlags;
(function (ReadStateFlags) {
    ReadStateFlags[ReadStateFlags["IS_GUILD_CHANNEL"] = 1] = "IS_GUILD_CHANNEL";
    ReadStateFlags[ReadStateFlags["IS_THREAD"] = 2] = "IS_THREAD";
    ReadStateFlags[ReadStateFlags["IS_MENTION_LOW_IMPORTANCE"] = 4] = "IS_MENTION_LOW_IMPORTANCE";
})(ReadStateFlags || (exports.ReadStateFlags = ReadStateFlags = {}));
//# sourceMappingURL=MessageAcknowledgeSchema.js.map