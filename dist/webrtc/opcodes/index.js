"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const util_1 = require("../util");
const BackendVersion_1 = require("./BackendVersion");
const Heartbeat_1 = require("./Heartbeat");
const Identify_1 = require("./Identify");
const Resume_1 = require("./Resume");
const SelectProtocol_1 = require("./SelectProtocol");
const Speaking_1 = require("./Speaking");
const Video_1 = require("./Video");
const Dave_1 = require("./Dave");
const ignore = async () => { };
exports.default = {
    [util_1.VoiceOPCodes.HEARTBEAT]: Heartbeat_1.onHeartbeat,
    [util_1.VoiceOPCodes.IDENTIFY]: Identify_1.onIdentify,
    [util_1.VoiceOPCodes.VOICE_BACKEND_VERSION]: BackendVersion_1.onBackendVersion,
    [util_1.VoiceOPCodes.VIDEO]: Video_1.onVideo,
    [util_1.VoiceOPCodes.SPEAKING]: Speaking_1.onSpeaking,
    [util_1.VoiceOPCodes.SELECT_PROTOCOL]: SelectProtocol_1.onSelectProtocol,
    [util_1.VoiceOPCodes.RESUME]: Resume_1.onResume,
    [util_1.VoiceOPCodes.SESSION_UPDATE]: ignore,
    [util_1.VoiceOPCodes.MEDIA_SINK_WANTS]: ignore,
    [util_1.VoiceOPCodes.NO_ROUTE]: ignore,
    [util_1.VoiceOPCodes.DAVE_PROTOCOL_TRANSITION_READY]: Dave_1.onDaveReadyForTransition,
    [util_1.VoiceOPCodes.MLS_KEY_PACKAGE]: Dave_1.onMlsKeyPackage,
    [util_1.VoiceOPCodes.MLS_COMMIT_WELCOME]: Dave_1.onMlsCommitWelcome,
    [util_1.VoiceOPCodes.MLS_INVALID_COMMIT_WELCOME]: Dave_1.onDaveInvalidCommitWelcome,
};
//# sourceMappingURL=index.js.map