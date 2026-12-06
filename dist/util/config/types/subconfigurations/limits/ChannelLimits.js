"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChannelLimits = void 0;
class ChannelLimits {
    allowSlowmodeBypass = false;
    maxPins = 500;
    maxTopic = 1024;
    maxWebhooks = 100;
    maxName = 100;
    maxGroupDmRecipients = 25; // everyone in a group DM, its owner included
    maxStaffGroupDmRecipients = 100;
}
exports.ChannelLimits = ChannelLimits;
//# sourceMappingURL=ChannelLimits.js.map