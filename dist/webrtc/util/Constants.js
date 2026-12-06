"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceOPCodes = void 0;
var VoiceOPCodes;
(function (VoiceOPCodes) {
    VoiceOPCodes[VoiceOPCodes["IDENTIFY"] = 0] = "IDENTIFY";
    VoiceOPCodes[VoiceOPCodes["SELECT_PROTOCOL"] = 1] = "SELECT_PROTOCOL";
    VoiceOPCodes[VoiceOPCodes["READY"] = 2] = "READY";
    VoiceOPCodes[VoiceOPCodes["HEARTBEAT"] = 3] = "HEARTBEAT";
    VoiceOPCodes[VoiceOPCodes["SESSION_DESCRIPTION"] = 4] = "SESSION_DESCRIPTION";
    VoiceOPCodes[VoiceOPCodes["SPEAKING"] = 5] = "SPEAKING";
    VoiceOPCodes[VoiceOPCodes["HEARTBEAT_ACK"] = 6] = "HEARTBEAT_ACK";
    VoiceOPCodes[VoiceOPCodes["RESUME"] = 7] = "RESUME";
    VoiceOPCodes[VoiceOPCodes["HELLO"] = 8] = "HELLO";
    VoiceOPCodes[VoiceOPCodes["RESUMED"] = 9] = "RESUMED";
    // 10 is unknown
    VoiceOPCodes[VoiceOPCodes["CLIENTS_CONNECT"] = 11] = "CLIENTS_CONNECT";
    VoiceOPCodes[VoiceOPCodes["VIDEO"] = 12] = "VIDEO";
    VoiceOPCodes[VoiceOPCodes["CLIENT_DISCONNECT"] = 13] = "CLIENT_DISCONNECT";
    VoiceOPCodes[VoiceOPCodes["SESSION_UPDATE"] = 14] = "SESSION_UPDATE";
    VoiceOPCodes[VoiceOPCodes["MEDIA_SINK_WANTS"] = 15] = "MEDIA_SINK_WANTS";
    VoiceOPCodes[VoiceOPCodes["VOICE_BACKEND_VERSION"] = 16] = "VOICE_BACKEND_VERSION";
    VoiceOPCodes[VoiceOPCodes["CHANNEL_OPTIONS_UPDATE"] = 17] = "CHANNEL_OPTIONS_UPDATE";
    VoiceOPCodes[VoiceOPCodes["CLIENT_FLAGS"] = 18] = "CLIENT_FLAGS";
    VoiceOPCodes[VoiceOPCodes["CLIENT_PLATFORM"] = 20] = "CLIENT_PLATFORM";
    // crypto crap...
    VoiceOPCodes[VoiceOPCodes["DAVE_PROTOCOL_PREPARE_TRANSITION"] = 21] = "DAVE_PROTOCOL_PREPARE_TRANSITION";
    VoiceOPCodes[VoiceOPCodes["DAVE_PROTOCOL_EXECUTE_TRANSITION"] = 22] = "DAVE_PROTOCOL_EXECUTE_TRANSITION";
    VoiceOPCodes[VoiceOPCodes["DAVE_PROTOCOL_TRANSITION_READY"] = 23] = "DAVE_PROTOCOL_TRANSITION_READY";
    VoiceOPCodes[VoiceOPCodes["DAVE_PROTOCOL_PREPARE_EPOCH"] = 24] = "DAVE_PROTOCOL_PREPARE_EPOCH";
    VoiceOPCodes[VoiceOPCodes["MLS_EXTERNAL_SENDER_PACKAGE"] = 25] = "MLS_EXTERNAL_SENDER_PACKAGE";
    VoiceOPCodes[VoiceOPCodes["MLS_KEY_PACKAGE"] = 26] = "MLS_KEY_PACKAGE";
    VoiceOPCodes[VoiceOPCodes["MLS_PROPOSALS"] = 27] = "MLS_PROPOSALS";
    VoiceOPCodes[VoiceOPCodes["MLS_COMMIT_WELCOME"] = 28] = "MLS_COMMIT_WELCOME";
    VoiceOPCodes[VoiceOPCodes["MLS_ANNOUNCE_COMMIT_TRANSITION"] = 29] = "MLS_ANNOUNCE_COMMIT_TRANSITION";
    VoiceOPCodes[VoiceOPCodes["MLS_WELCOME"] = 30] = "MLS_WELCOME";
    VoiceOPCodes[VoiceOPCodes["MLS_INVALID_COMMIT_WELCOME"] = 31] = "MLS_INVALID_COMMIT_WELCOME";
    // no more cypto crap?
    VoiceOPCodes[VoiceOPCodes["NO_ROUTE"] = 32] = "NO_ROUTE";
})(VoiceOPCodes || (exports.VoiceOPCodes = VoiceOPCodes = {}));
//# sourceMappingURL=Constants.js.map