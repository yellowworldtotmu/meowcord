"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InviteTargetUsersJobStatus = exports.InviteFlags = exports.InviteType = void 0;
var InviteType;
(function (InviteType) {
    InviteType[InviteType["GUILD"] = 0] = "GUILD";
    InviteType[InviteType["GROUP_DM"] = 1] = "GROUP_DM";
    InviteType[InviteType["FRIEND"] = 2] = "FRIEND";
})(InviteType || (exports.InviteType = InviteType = {}));
var InviteFlags;
(function (InviteFlags) {
    InviteFlags[InviteFlags["IS_GUEST_INVITE"] = 1] = "IS_GUEST_INVITE";
    InviteFlags[InviteFlags["IS_VIEWED"] = 2] = "IS_VIEWED";
    InviteFlags[InviteFlags["IS_ENHANCED"] = 4] = "IS_ENHANCED";
    InviteFlags[InviteFlags["IS_APPLICATION_BYPASS"] = 8] = "IS_APPLICATION_BYPASS";
})(InviteFlags || (exports.InviteFlags = InviteFlags = {}));
var InviteTargetUsersJobStatus;
(function (InviteTargetUsersJobStatus) {
    InviteTargetUsersJobStatus[InviteTargetUsersJobStatus["UNSPECIFIED"] = 0] = "UNSPECIFIED";
    InviteTargetUsersJobStatus[InviteTargetUsersJobStatus["PROCESSING"] = 1] = "PROCESSING";
    InviteTargetUsersJobStatus[InviteTargetUsersJobStatus["COMPLETED"] = 2] = "COMPLETED";
    InviteTargetUsersJobStatus[InviteTargetUsersJobStatus["FAILED"] = 3] = "FAILED";
})(InviteTargetUsersJobStatus || (exports.InviteTargetUsersJobStatus = InviteTargetUsersJobStatus = {}));
//# sourceMappingURL=Invite.js.map