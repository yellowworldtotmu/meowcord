"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InteractionCallbackType = void 0;
var InteractionCallbackType;
(function (InteractionCallbackType) {
    InteractionCallbackType[InteractionCallbackType["PONG"] = 1] = "PONG";
    InteractionCallbackType[InteractionCallbackType["ACKNOWLEDGE"] = 2] = "ACKNOWLEDGE";
    InteractionCallbackType[InteractionCallbackType["CHANNEL_MESSAGE"] = 3] = "CHANNEL_MESSAGE";
    InteractionCallbackType[InteractionCallbackType["CHANNEL_MESSAGE_WITH_SOURCE"] = 4] = "CHANNEL_MESSAGE_WITH_SOURCE";
    InteractionCallbackType[InteractionCallbackType["DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE"] = 5] = "DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE";
    InteractionCallbackType[InteractionCallbackType["DEFERRED_UPDATE_MESSAGE"] = 6] = "DEFERRED_UPDATE_MESSAGE";
    InteractionCallbackType[InteractionCallbackType["UPDATE_MESSAGE"] = 7] = "UPDATE_MESSAGE";
    InteractionCallbackType[InteractionCallbackType["APPLICATION_COMMAND_AUTOCOMPLETE_RESULT"] = 8] = "APPLICATION_COMMAND_AUTOCOMPLETE_RESULT";
    InteractionCallbackType[InteractionCallbackType["MODAL"] = 9] = "MODAL";
    InteractionCallbackType[InteractionCallbackType["PREMIUM_REQUIRED"] = 10] = "PREMIUM_REQUIRED";
    InteractionCallbackType[InteractionCallbackType["IFRAME_MODAL"] = 11] = "IFRAME_MODAL";
    InteractionCallbackType[InteractionCallbackType["LAUNCH_ACTIVITY"] = 12] = "LAUNCH_ACTIVITY";
})(InteractionCallbackType || (exports.InteractionCallbackType = InteractionCallbackType = {}));
//# sourceMappingURL=InteractionCallbackType.js.map