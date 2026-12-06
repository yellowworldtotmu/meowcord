"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const util_1 = require("@spacebar/util");
const Heartbeat_1 = require("./Heartbeat");
const Identify_1 = require("./Identify");
const LazyRequest_1 = require("./LazyRequest");
const PresenceUpdate_1 = require("./PresenceUpdate");
const RequestGuildMembers_1 = require("./RequestGuildMembers");
const Resume_1 = require("./Resume");
const VoiceStateUpdate_1 = require("./VoiceStateUpdate");
const GuildSubscriptionsBulk_1 = require("./GuildSubscriptionsBulk");
const StreamCreate_1 = require("./StreamCreate");
const StreamDelete_1 = require("./StreamDelete");
const StreamWatch_1 = require("./StreamWatch");
const GuildSync_1 = require("./GuildSync");
const RequestChannelStatuses_1 = require("./RequestChannelStatuses");
const RequestChannelInfo_1 = require("./RequestChannelInfo");
const CallConnect_1 = require("./CallConnect");
const StreamSetPaused_1 = require("./StreamSetPaused");
const RequestSoundboardSounds_1 = require("./RequestSoundboardSounds");
const streamHandlers = { create: [18, StreamCreate_1.onStreamCreate], watch: [20, StreamWatch_1.onStreamWatch], delete: [19, StreamDelete_1.onStreamDelete], paused: [22, StreamSetPaused_1.onStreamSetPaused] };
util_1.FederatedVoice.setStreamApplier(async (user_id, session_id, operation, body) => {
    const [op, handler] = streamHandlers[operation];
    await handler.call({ user_id, session_id, close: () => undefined }, { op, d: body });
});
exports.default = {
    1: Heartbeat_1.onHeartbeat,
    2: Identify_1.onIdentify,
    3: PresenceUpdate_1.onPresenceUpdate,
    4: VoiceStateUpdate_1.onVoiceStateUpdate,
    // 5: Voice Server Ping
    6: Resume_1.onResume,
    // 7: Reconnect: You should attempt to reconnect and resume immediately.
    8: RequestGuildMembers_1.onRequestGuildMembers,
    // 9: Invalid Session
    // 10: Hello
    12: GuildSync_1.onGuildSync, // technically deprecated, bt should be less finnicky?
    13: CallConnect_1.onCallConnect,
    14: LazyRequest_1.onLazyRequest,
    18: StreamCreate_1.onStreamCreate,
    19: StreamDelete_1.onStreamDelete,
    20: StreamWatch_1.onStreamWatch,
    21: () => { },
    22: StreamSetPaused_1.onStreamSetPaused,
    31: RequestSoundboardSounds_1.onRequestSoundboardSounds,
    36: RequestChannelStatuses_1.onRequestChannelStatuses,
    37: GuildSubscriptionsBulk_1.onGuildSubscriptionsBulk,
    40: Heartbeat_1.onHeartbeat, // same as 1, except with extra data
    41: () => { }, // "Update Time Spent Session ID", just tracking nonsense
    43: RequestChannelInfo_1.onRequestChannelInfo, // extended op36...?
};
//# sourceMappingURL=index.js.map