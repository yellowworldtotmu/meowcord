"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RegisterConfiguration = void 0;
const subconfigurations_1 = require("./subconfigurations");
class RegisterConfiguration {
    email = new subconfigurations_1.RegistrationEmailConfiguration();
    dateOfBirth = new subconfigurations_1.DateOfBirthConfiguration();
    password = new subconfigurations_1.PasswordConfiguration();
    joinReason = new subconfigurations_1.RegistrationJoinReasonConfiguration();
    requireApproval = false;
    disabled = false;
    requireCaptcha = true;
    requireInvite = false;
    instanceInvites = new subconfigurations_1.InstanceInviteConfiguration();
    guestsRequireInvite = true;
    allowNewRegistration = true;
    allowMultipleAccounts = true;
    blockIpDataCoThreatTypes = ["tor", "icloud_relay", "proxy", "datacenter", "anonymous", "known_attacker", "known_abuser", "threat"]; // matching ipdata's threat.is_* fields as of 2025/11/30, minus bogon
    blockAsnTypes = [""];
    blockAsns = [""];
    blockAbuseIpDbAboveScore = 75; // 0 to disable
    incrementingDiscriminators = false; // random otherwise
    defaultRights = "875069521787904"; // See `bun run generate:rights`
    enableAbuseIpDb = false;
    enableIpData = false;
    blacklistedUsernames = []; // nobody can register or rename to these; `*` matches any run of characters
}
exports.RegisterConfiguration = RegisterConfiguration;
//# sourceMappingURL=RegisterConfiguration.js.map